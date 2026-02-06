import { serve } from 'std/http/server.ts';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenerativeAI } from 'npm:@google/generative-ai@0.24.1';
import { corsHeaders } from '../_shared/cors.ts';
import { verifyRequestAuth } from '../_shared/auth.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY') ?? '';

const INTERVIEW_QUESTIONS_CREDITS = 8;

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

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

    const companyId = (payload as Record<string, unknown>)?.company_id as string | undefined;
    const jobId = (payload as Record<string, unknown>)?.job_id as string | null | undefined;
    const candidateId = (payload as Record<string, unknown>)?.candidate_id as string | null | undefined;
    const count = Number((payload as Record<string, unknown>)?.count ?? 6);
    const userIdFromPayload = (payload as Record<string, unknown>)?.user_id as string | undefined;

    if (!companyId) {
      return new Response(JSON.stringify({ error: 'company_id is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return new Response(JSON.stringify({ error: 'Supabase environment is not configured' }), {
        status: 500,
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

    const effectiveUserId =
      auth.kind === 'authenticated' ? auth.userId : userIdFromPayload ?? null;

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
      auth.kind === 'service_role'
        ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
        : supabase;

    if (auth.kind === 'service_role' && !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(JSON.stringify({ error: 'Service role key is required for service_role invocation' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const job = jobId
      ? await dbClient
          .from('jobs')
          .select('id, title, description, required_skills, company_id')
          .eq('id', jobId)
          .single()
      : { data: null, error: null };

    if (job?.error) {
      return new Response(JSON.stringify({ error: 'Job not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (job?.data && job.data.company_id !== companyId) {
      return new Response(JSON.stringify({ error: 'Job/company mismatch' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const candidate = candidateId
      ? await dbClient
          .from('candidates')
          .select('id, name, company_id')
          .eq('id', candidateId)
          .single()
      : { data: null, error: null };

    if (candidate?.error) {
      return new Response(JSON.stringify({ error: 'Candidate not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (candidate?.data && candidate.data.company_id !== companyId) {
      return new Response(JSON.stringify({ error: 'Candidate/company mismatch' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: creditResult, error: creditError } = await dbClient.rpc('consume_credits', {
      _company_id: companyId,
      _user_id: effectiveUserId,
      _action_type: 'INTERVIEW_QUESTIONS',
      _credits: INTERVIEW_QUESTIONS_CREDITS,
      _model: GEMINI_API_KEY ? 'gemini-2.0-flash' : 'stub-questions-v1',
      _provider: 'edge-functions',
      _metadata: { job_id: jobId, candidate_id: candidateId },
    });

    if (creditError) {
      return new Response(JSON.stringify({ error: creditError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const creditEntry = Array.isArray(creditResult) ? creditResult[0] : creditResult;
    if (!creditEntry?.ok) {
      return new Response(JSON.stringify({ error: 'out_of_credits', credits_remaining: creditEntry?.credits_remaining ?? 0 }), {
        status: 402,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const jobTitle = job?.data?.title ?? 'the role';
    const candidateName = candidate?.data?.name ?? 'the candidate';
    const skills = Array.isArray(job?.data?.required_skills) && job.data.required_skills.length > 0
      ? job.data.required_skills.slice(0, 3)
      : ['collaboration', 'communication'];

    const questionsBase = [
      `Walk me through a recent project relevant to ${jobTitle}.`,
      `How would you prioritize competing stakeholders for ${jobTitle}?`,
      `Describe a time you improved a process related to ${skills.join(', ')}.`,
      `What does success look like for ${candidateName} in this role?`,
      `How do you stay current with best practices for ${jobTitle}?`,
      `Share an example of a challenging hire and how you approached it.`,
      `How would you measure impact in the first 90 days?`,
    ];

    let questions = questionsBase.slice(0, Math.max(3, Math.min(count, questionsBase.length)));

    if (GEMINI_API_KEY) {
      try {
        const model = new GoogleGenerativeAI(GEMINI_API_KEY).getGenerativeModel({
          model: 'gemini-2.0-flash',
        });

        const prompt = `
You are an interview question generator.
Return ONLY JSON: { "questions": string[] }.
Job title: ${jobTitle}
Job description: ${job?.data?.description ?? 'N/A'}
Required skills: ${skills.join(', ') || 'N/A'}
Candidate: ${candidateName}
Requested count: ${count}
Questions must be specific to the role, diverse across behavioral/technical, concise, and non-duplicative.
`;

        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        });
        const parsed = JSON.parse(result.response.text());
        if (Array.isArray(parsed?.questions) && parsed.questions.length > 0) {
          questions = parsed.questions.map((q: unknown) => String(q).trim()).filter(Boolean).slice(0, Math.max(3, Math.min(count, 12)));
        }
      } catch {
        // fall back to default questions
      }
    }

    const { data: interviewQuestion, error: insertError } = await dbClient
      .from('interview_questions')
      .insert({
        company_id: companyId,
        job_id: jobId ?? null,
        candidate_id: candidateId ?? null,
        created_by: effectiveUserId,
        questions,
      })
      .select('*')
      .single();

    if (insertError || !interviewQuestion) {
      return new Response(JSON.stringify({ error: 'Failed to save interview questions' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ interview_question: interviewQuestion, credits_remaining: creditEntry.credits_remaining }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
