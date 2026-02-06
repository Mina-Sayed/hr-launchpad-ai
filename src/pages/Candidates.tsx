import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {
  attachCandidateCv,
  createCandidate,
  deleteCandidate,
  listCandidates,
  updateCandidate,
} from '@/lib/api/candidates';
import { analyzeResume, generateInterviewQuestions, listInterviewQuestions } from '@/lib/api/ai';
import { listJobs } from '@/lib/api/jobs';
import { createCvSignedUrl, uploadCandidateCv } from '@/lib/api/storage';
import { Candidate, CandidateStatus, InterviewQuestion } from '@/types/database';

const statusOptions: CandidateStatus[] = ['NEW', 'SHORTLISTED', 'INTERVIEW', 'REJECTED', 'HIRED'];
const NO_JOB_VALUE = 'unassigned';
const allowedTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const maxFileSizeBytes = 10 * 1024 * 1024;

const resolveAiErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error) {
    if (error.message.includes('out_of_credits')) {
      return 'You are out of AI credits. Upgrade your plan to continue.';
    }
    return error.message;
  }
  return fallback;
};

export default function Candidates() {
  const { currentCompany, currentMembership, user, refreshCredits } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const canDeleteCandidate =
    currentMembership?.role === 'OWNER' || currentMembership?.role === 'HR_MANAGER';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobId, setJobId] = useState<string | null>(null);
  const [status, setStatus] = useState<CandidateStatus>('NEW');
  const [notes, setNotes] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);

  const candidatesQuery = useQuery({
    queryKey: ['candidates', currentCompany?.id],
    queryFn: () => listCandidates(currentCompany?.id ?? ''),
    enabled: Boolean(currentCompany?.id),
  });

  const jobsQuery = useQuery({
    queryKey: ['jobs', currentCompany?.id],
    queryFn: () => listJobs(currentCompany?.id ?? ''),
    enabled: Boolean(currentCompany?.id),
  });

  const interviewQuestionsQuery = useQuery({
    queryKey: ['interview-questions', currentCompany?.id],
    queryFn: () => listInterviewQuestions(currentCompany?.id ?? ''),
    enabled: Boolean(currentCompany?.id),
  });

  const invalidateCandidates = async () => {
    await queryClient.invalidateQueries({ queryKey: ['candidates', currentCompany?.id] });
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!currentCompany || !user) {
        throw new Error('Workspace not ready');
      }

      if (cvFile) {
        if (!allowedTypes.includes(cvFile.type)) {
          throw new Error('Upload a PDF or Word document.');
        }
        if (cvFile.size > maxFileSizeBytes) {
          throw new Error('File must be 10MB or less.');
        }
      }

      const candidate = await createCandidate(currentCompany.id, user.id, {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        job_id: jobId,
        status,
        notes: notes.trim() || null,
      });

      let uploadError: string | null = null;
      if (cvFile) {
        try {
          const upload = await uploadCandidateCv(currentCompany.id, candidate.id, cvFile);
          await attachCandidateCv(candidate.id, {
            cv_bucket: 'cvs',
            cv_path: upload.path,
            cv_filename: cvFile.name,
            cv_mime_type: cvFile.type,
            cv_size_bytes: cvFile.size,
          });
        } catch (error) {
          uploadError = error instanceof Error ? error.message : 'CV upload failed.';
        }
      }

      return { uploadError };
    },
    onSuccess: async ({ uploadError }) => {
      toast({ title: 'Candidate added', description: 'Candidate profile created.' });
      if (uploadError) {
        toast({
          title: 'CV upload failed',
          description: 'Candidate created, but CV upload failed. You can retry upload.',
          variant: 'destructive',
        });
      }
      setName('');
      setEmail('');
      setPhone('');
      setJobId(null);
      setStatus('NEW');
      setNotes('');
      setCvFile(null);
      await invalidateCandidates();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to add candidate.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      candidateId,
      updates,
    }: {
      candidateId: string;
      updates: { status?: CandidateStatus; job_id?: string | null };
    }) => {
      return updateCandidate(candidateId, updates);
    },
    onSuccess: async () => {
      await invalidateCandidates();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to update candidate.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (candidateId: string) => deleteCandidate(candidateId),
    onSuccess: async () => {
      toast({ title: 'Candidate deleted', description: 'Candidate was removed from the pipeline.' });
      await queryClient.invalidateQueries({ queryKey: ['candidates', currentCompany?.id] });
      await queryClient.invalidateQueries({ queryKey: ['interview-questions', currentCompany?.id] });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to delete candidate.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const analysisMutation = useMutation({
    mutationFn: async (candidate: Candidate) => {
      if (!currentCompany) {
        throw new Error('Workspace not ready');
      }
      return analyzeResume(currentCompany.id, candidate.id, candidate.job_id);
    },
    onSuccess: async () => {
      toast({ title: 'Analysis complete', description: 'AI summary and skills are updated.' });
      await invalidateCandidates();
      await refreshCredits();
    },
    onError: (error) => {
      const message = resolveAiErrorMessage(error, 'Unable to analyze resume.');
      toast({ title: 'Analysis failed', description: message, variant: 'destructive' });
    },
  });

  const questionsMutation = useMutation({
    mutationFn: async (candidate: Candidate) => {
      if (!currentCompany) {
        throw new Error('Workspace not ready');
      }
      return generateInterviewQuestions(currentCompany.id, candidate.job_id ?? null, candidate.id, 6);
    },
    onSuccess: async () => {
      toast({ title: 'Questions generated', description: 'Interview questions are ready.' });
      await queryClient.invalidateQueries({ queryKey: ['interview-questions', currentCompany?.id] });
      await refreshCredits();
    },
    onError: (error) => {
      const message = resolveAiErrorMessage(error, 'Unable to generate questions.');
      toast({ title: 'Generation failed', description: message, variant: 'destructive' });
    },
  });

  const jobOptions = useMemo(() => jobsQuery.data ?? [], [jobsQuery.data]);
  const interviewQuestionsByCandidate = useMemo(() => {
    const map = new Map<string, InterviewQuestion[]>();
    (interviewQuestionsQuery.data ?? []).forEach((entry) => {
      if (!entry.candidate_id) {
        return;
      }
      const existing = map.get(entry.candidate_id) ?? [];
      existing.push(entry);
      map.set(entry.candidate_id, existing);
    });
    return map;
  }, [interviewQuestionsQuery.data]);

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Candidates</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">Pipeline management</h1>
            <p className="mt-3 text-muted-foreground">
              Track candidates and update their status through the hiring funnel.
            </p>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-foreground">Add candidate</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="candidateName">Full name</Label>
                <Input
                  id="candidateName"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Jordan Lee"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="candidateEmail">Email</Label>
                <Input
                  id="candidateEmail"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="jordan@candidate.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="candidatePhone">Phone</Label>
                <Input
                  id="candidatePhone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+1 555 555 5555"
                />
              </div>
              <div className="space-y-2">
                <Label>Job</Label>
                <Select
                  value={jobId ?? NO_JOB_VALUE}
                  onValueChange={(value) => setJobId(value === NO_JOB_VALUE ? null : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Assign to a job" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_JOB_VALUE}>Unassigned</SelectItem>
                    {jobOptions.map((job) => (
                      <SelectItem key={job.id} value={job.id}>
                        {job.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as CandidateStatus)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option.replace('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cv">CV upload (PDF or DOCX)</Label>
                <Input
                  id="cv"
                  type="file"
                  accept={allowedTypes.join(',')}
                  onChange={(event) => setCvFile(event.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-muted-foreground">10MB max.</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Add notes from the intake call or resume review."
                rows={3}
              />
            </div>
            <Button type="submit" className="btn-hero" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Adding...' : 'Add candidate'}
            </Button>
          </form>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground">Candidate list</h2>
            {candidatesQuery.isLoading ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading candidates...</p>
            ) : candidatesQuery.data && candidatesQuery.data.length > 0 ? (
              <div className="mt-4 space-y-4">
                {candidatesQuery.data.map((candidate) => {
                  const isDeleting =
                    deleteMutation.isPending && deleteMutation.variables === candidate.id;

                  return (
                    <div key={candidate.id} className="flex flex-col gap-4 rounded-xl border border-border p-4">
                      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-foreground">{candidate.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {candidate.email || 'No email'} · {candidate.phone || 'No phone'}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Badge variant="outline">{candidate.status}</Badge>
                            {candidate.job?.title && <Badge variant="secondary">{candidate.job.title}</Badge>}
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <Select
                            value={candidate.status}
                            onValueChange={(value) =>
                              updateMutation.mutate({
                                candidateId: candidate.id,
                                updates: { status: value as CandidateStatus },
                              })
                            }
                          >
                            <SelectTrigger className="w-[160px]">
                              <SelectValue placeholder="Update status" />
                            </SelectTrigger>
                            <SelectContent>
                              {statusOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option.replace('_', ' ')}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select
                            value={candidate.job_id ?? NO_JOB_VALUE}
                            onValueChange={(value) =>
                              updateMutation.mutate({
                                candidateId: candidate.id,
                                updates: { job_id: value === NO_JOB_VALUE ? null : value },
                              })
                            }
                          >
                            <SelectTrigger className="w-[180px]">
                              <SelectValue placeholder="Assign job" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NO_JOB_VALUE}>Unassigned</SelectItem>
                              {jobOptions.map((job) => (
                                <SelectItem key={job.id} value={job.id}>
                                  {job.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {candidate.cv_path ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                const url = await createCvSignedUrl(candidate.cv_path);
                                window.open(url, '_blank', 'noopener,noreferrer');
                              } catch (error) {
                                const message =
                                  error instanceof Error ? error.message : 'Unable to fetch CV.';
                                toast({
                                  title: 'Error',
                                  description: message,
                                  variant: 'destructive',
                                });
                              }
                            }}
                          >
                            Download CV
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">No CV uploaded</span>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => analysisMutation.mutate(candidate)}
                          disabled={analysisMutation.isPending}
                        >
                          {analysisMutation.isPending ? 'Analyzing...' : 'Analyze resume'}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => questionsMutation.mutate(candidate)}
                          disabled={questionsMutation.isPending}
                        >
                          {questionsMutation.isPending ? 'Generating...' : 'Generate questions'}
                        </Button>
                        {canDeleteCandidate && (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => {
                              const confirmed = window.confirm(
                                `Delete candidate "${candidate.name}"? This cannot be undone.`,
                              );
                              if (!confirmed) {
                                return;
                              }
                              deleteMutation.mutate(candidate.id);
                            }}
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </Button>
                        )}
                      </div>

                      {candidate.ai_summary && (
                        <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4">
                          <p className="text-sm font-semibold text-foreground">AI summary</p>
                          <p className="mt-2 text-sm text-muted-foreground">{candidate.ai_summary}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {(candidate.extracted_skills ?? []).map((skill) => (
                              <Badge key={skill} variant="outline">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                          {candidate.match_score !== null && (
                            <p className="mt-3 text-xs text-muted-foreground">
                              Match score: {candidate.match_score}
                            </p>
                          )}
                        </div>
                      )}

                      {(() => {
                        const questions = interviewQuestionsByCandidate.get(candidate.id) ?? [];
                        if (questions.length === 0) {
                          return null;
                        }
                        const latest = questions[0];
                        return (
                          <div className="rounded-xl border border-border bg-card p-4">
                            <p className="text-sm font-semibold text-foreground">Interview questions</p>
                            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                              {latest.questions.map((question) => (
                                <li key={question}>{question}</li>
                              ))}
                            </ul>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No candidates yet.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
