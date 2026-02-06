import { serve } from 'std/http/server.ts';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenerativeAI } from 'npm:@google/generative-ai@0.24.1';
import { corsHeaders } from '../_shared/cors.ts';
import { verifyRequestAuth } from '../_shared/auth.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') ?? '';

const RESUME_ANALYSIS_CREDITS = 10;

const normalizeText = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9+.#]+/g, ' ').trim();

const dedupe = (items: string[]) => Array.from(new Set(items));

const hasUsableText = (tokens: string[]) => {
  if (tokens.length < 40) {
    return false;
  }
  const alphaHeavy = tokens.filter((token) => /[A-Za-z]{3,}/.test(token)).length;
  return alphaHeavy / tokens.length >= 0.4;
};

const extractResumeText = (mimeType: string | null, data: ArrayBuffer) => {
  if (!mimeType) return '';
  if (mimeType.startsWith('text/')) {
    return new TextDecoder().decode(data).trim();
  }
  if (mimeType === 'application/pdf') {
    const decoded = new TextDecoder().decode(data);
    const cleaned = decoded.replace(/[^\x20-\x7E]+/g, ' ');
    const tokens = cleaned.match(/[A-Za-z0-9][A-Za-z0-9+.#/-]{2,}/g) ?? [];
    if (!hasUsableText(tokens)) {
      return '';
    }
    return tokens.join(' ');
  }
  return '';
};

const summarizeEducation = (text: string) => {
  const lower = text.toLowerCase();
  if (lower.includes('phd') || lower.includes('doctorate')) return 'Doctorate level education mentioned.';
  if (lower.includes('master')) return "Master's level education mentioned.";
  if (lower.includes('bachelor')) return "Bachelor's level education mentioned.";
  if (lower.includes('associate')) return 'Associate degree mentioned.';
  return 'Education not explicitly stated.';
};

const summarizeExperience = (text: string) => {
  const matches = Array.from(text.matchAll(/(\d+)\+?\s+(?:years|yrs)\b/gi))
    .map((match) => Number(match[1]))
    .filter((value) => Number.isFinite(value));
  if (matches.length === 0) return 'Experience duration not clearly stated.';
  const maxYears = Math.max(...matches);
  return `${maxYears}+ years of experience mentioned.`;
};

const safeParseJson = (raw: string) => {
  // 1) Try direct JSON
  try {
    return JSON.parse(raw);
  } catch {
    // 2) Strip markdown fences if present
    const trimmed = raw.trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch?.[1]) {
      try {
        return JSON.parse(fenceMatch[1]);
      } catch {
        /* ignore */
      }
    }

    // 3) Best-effort: extract first {...} block
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const slice = trimmed.slice(start, end + 1);
      return JSON.parse(slice);
    }

    throw new Error('Failed to parse JSON response from Gemini');
  }
};

const generateAiAssessment = async (params: {
  resumeText: string;
  jobTitle: string;
  jobDescription?: string | null;
  requiredSkills: string[];
}) => {
  if (!GEMINI_API_KEY) return null;

  const model = new GoogleGenerativeAI(GEMINI_API_KEY).getGenerativeModel({
    model: 'gemini-2.0-flash',
  });

  const prompt = `
You are an ATS scoring assistant. Analyze the candidate resume and return JSON only.

Resume:
${params.resumeText || 'N/A'}

Job Title: ${params.jobTitle || 'N/A'}
Job Description: ${params.jobDescription || 'N/A'}
Required Skills: ${params.requiredSkills.join(', ') || 'N/A'}

Return strict JSON with:
{
  "summary": string (concise, 2 sentences),
  "ai_score": integer 0-100 (overall strength),
  "extracted_skills": string[] (deduped, max 10),
  "extracted_experience": string (short),
  "extracted_education": string (short),
  "match_score": integer 0-100 (fit for this job),
  "match_reasons": string[] (2-4 concise reasons)
}
`;

  const result = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.2,
    },
  });

  const text = result.response.text();
  return safeParseJson(text);
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const payload = await req.json().catch(() => null);
    if (!payload || typeof payload !== 'object') {
      return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const candidateId = (payload as Record<string, unknown>)?.candidate_id as string | undefined;
    const companyId = (payload as Record<string, unknown>)?.company_id as string | undefined;
    const userIdFromPayload = (payload as Record<string, unknown>)?.user_id as string | undefined;

    if (!candidateId || !companyId) {
      return new Response(JSON.stringify({ error: 'candidate_id and company_id are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return new Response(JSON.stringify({ error: 'Supabase environment is not configured' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const auth = await verifyRequestAuth(authHeader).catch(() => null);
    if (!auth) {
      return new Response(JSON.stringify({ error: 'Invalid JWT' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const effectiveUserId = auth.kind === 'authenticated' ? auth.userId : userIdFromPayload ?? null;
    if (!effectiveUserId) {
      return new Response(JSON.stringify({ error: 'user_id is required for service role invocation' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${auth.token}` } },
    });

    const dbClient =
      auth.kind === 'service_role' ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) : supabase;

    if (auth.kind === 'service_role' && !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'Service role key is required for service_role invocation' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: candidate, error: candidateError } = await dbClient
      .from('candidates')
      .select(
        'id, name, company_id, notes, cv_bucket, cv_path, cv_mime_type, job:jobs(id, title, description, required_skills)'
      )
      .eq('id', candidateId)
      .single();

    if (candidateError || !candidate) {
      return new Response(JSON.stringify({ error: 'Candidate not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (candidate.company_id !== companyId) {
      return new Response(JSON.stringify({ error: 'Candidate/company mismatch' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: creditResult, error: creditError } = await dbClient.rpc('consume_credits', {
      _company_id: companyId,
      _user_id: effectiveUserId,
      _action_type: 'RESUME_ANALYSIS',
      _credits: RESUME_ANALYSIS_CREDITS,
      _model: 'gemini-2.0-flash',
      _provider: 'edge-functions',
      _metadata: { candidate_id: candidateId },
    });

    if (creditError) {
      return new Response(JSON.stringify({ error: creditError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const creditEntry = Array.isArray(creditResult) ? creditResult[0] : creditResult;
    if (!creditEntry?.ok) {
      return new Response(
        JSON.stringify({ error: 'out_of_credits', credits_remaining: creditEntry?.credits_remaining ?? 0 }),
        { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let resumeText = '';
    let resumeSource: 'cv' | 'notes' | 'none' = 'none';

    if (candidate.cv_path && candidate.cv_bucket) {
      const storageClient = SUPABASE_SERVICE_ROLE_KEY ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) : supabase;
      const { data: cvFile } = await storageClient.storage.from(candidate.cv_bucket).download(candidate.cv_path);
      if (cvFile) {
        const buffer = await cvFile.arrayBuffer();
        resumeText = extractResumeText(candidate.cv_mime_type ?? null, buffer);
        if (resumeText) resumeSource = 'cv';
      }
    }

    if (!resumeText && candidate.notes) {
      resumeText = candidate.notes;
      resumeSource = 'notes';
    }

    const jobTitle = candidate.job?.title ?? 'the role';
    const requiredSkills = Array.isArray(candidate.job?.required_skills)
      ? candidate.job.required_skills.filter((s) => typeof s === 'string' && s.trim().length > 0)
      : [];

    const normalizedResume = normalizeText(resumeText);
    const matchedSkills = requiredSkills.filter((skill) => normalizedResume.includes(normalizeText(skill)));
    const uniqueMatched = dedupe(matchedSkills);

    const skillCount = requiredSkills.length;
    const matchRatio = skillCount > 0 ? uniqueMatched.length / skillCount : 0;
    const fallbackScore = skillCount > 0 ? Math.round(35 + matchRatio * 65) : 50;

    const aiResult = await generateAiAssessment({
      resumeText,
      jobTitle,
      jobDescription: candidate.job?.description ?? null,
      requiredSkills,
    }).catch(() => null);

    const summary =
      aiResult?.summary ??
      `Summary for ${candidate.name}: ${
        uniqueMatched.length > 0
          ? `Matched skills for ${jobTitle} include ${uniqueMatched.slice(0, 3).join(', ')}.`
          : `Limited skill match signals for ${jobTitle}.`
      }`;

    const resumeNote =
      resumeSource === 'cv'
        ? 'Resume text analyzed from PDF CV.'
        : resumeSource === 'notes'
          ? 'Resume text unavailable; used candidate notes.'
          : candidate.cv_mime_type
            ? 'Resume text unavailable; upload a PDF for best results.'
            : 'Resume text unavailable; no notes provided.';

    const matchReasons = [
      skillCount > 0 ? `Matched ${uniqueMatched.length} of ${skillCount} required skills.` : 'No required skills defined for this job.',
      uniqueMatched.length > 0 ? `Matched skills: ${uniqueMatched.slice(0, 6).join(', ')}.` : 'No explicit skill matches found in resume text.',
      resumeNote,
    ];

    const { data: updatedCandidate, error: updateError } = await dbClient
      .from('candidates')
      .update({
        ai_summary: summary,
        ai_score: aiResult?.ai_score ?? fallbackScore,
        extracted_skills:
          Array.isArray(aiResult?.extracted_skills) && aiResult.extracted_skills.length > 0
            ? dedupe(aiResult.extracted_skills.map((s: unknown) => String(s).trim()).filter(Boolean)).slice(0, 10)
            : uniqueMatched,
        extracted_experience: aiResult?.extracted_experience ?? summarizeExperience(resumeText),
        extracted_education: aiResult?.extracted_education ?? summarizeEducation(resumeText),
        match_score: aiResult?.match_score ?? fallbackScore,
        match_reasons:
          Array.isArray(aiResult?.match_reasons) && aiResult.match_reasons.length > 0
            ? aiResult.match_reasons.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 6)
            : matchReasons,
      })
      .eq('id', candidateId)
      .select('*')
      .single();

    if (updateError || !updatedCandidate) {
      return new Response(JSON.stringify({ error: 'Failed to update candidate analysis' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ candidate: updatedCandidate, credits_remaining: creditEntry.credits_remaining }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
