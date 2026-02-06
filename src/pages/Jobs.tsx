import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { deleteJob, listJobs } from '@/lib/api/jobs';

export default function Jobs() {
  const { currentCompany, currentMembership } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const canDeleteJob = currentMembership?.role === 'OWNER' || currentMembership?.role === 'HR_MANAGER';

  const jobsQuery = useQuery({
    queryKey: ['jobs', currentCompany?.id],
    queryFn: () => listJobs(currentCompany?.id ?? ''),
    enabled: Boolean(currentCompany?.id),
  });

  const deleteMutation = useMutation({
    mutationFn: (jobId: string) => deleteJob(jobId),
    onSuccess: async () => {
      toast({ title: 'Job deleted', description: 'The job and related references were removed.' });
      await queryClient.invalidateQueries({ queryKey: ['jobs', currentCompany?.id] });
      await queryClient.invalidateQueries({ queryKey: ['candidates', currentCompany?.id] });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to delete job.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Jobs</p>
              <h1 className="mt-2 text-3xl font-semibold text-foreground">Open roles</h1>
              <p className="mt-3 text-muted-foreground">
                Create and manage job requisitions scoped to {currentCompany?.name ?? 'your workspace'}.
              </p>
            </div>
            <Button asChild className="btn-hero">
              <Link to="/jobs/new">Create job</Link>
            </Button>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            {jobsQuery.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading jobs...</p>
            ) : jobsQuery.data && jobsQuery.data.length > 0 ? (
              <div className="space-y-4">
                {jobsQuery.data.map((job) => {
                  const isDeleting = deleteMutation.isPending && deleteMutation.variables === job.id;

                  return (
                    <div key={job.id} className="flex flex-col gap-4 rounded-xl border border-border p-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <h2 className="text-lg font-semibold text-foreground">{job.title}</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {job.location || 'Location not set'} · {job.experience_level || 'Experience TBD'}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <Badge variant="secondary">{job.status}</Badge>
                          {job.required_skills.slice(0, 3).map((skill) => (
                            <Badge key={skill} variant="outline">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                          <Link to={`/jobs/${job.id}`}>Edit</Link>
                        </Button>
                        {canDeleteJob && (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={isDeleting}
                            onClick={() => {
                              const confirmed = window.confirm(
                                `Delete "${job.title}"? Candidates linked to this job will become unassigned.`,
                              );
                              if (!confirmed) {
                                return;
                              }
                              deleteMutation.mutate(job.id);
                            }}
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No jobs yet. Create your first role.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
