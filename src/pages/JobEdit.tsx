import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AppHeader } from '@/components/layout/AppHeader';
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
import { createJob, getJob, updateJob } from '@/lib/api/jobs';
import { JobStatus } from '@/types/database';

const statusOptions: JobStatus[] = ['OPEN', 'CLOSED'];

export default function JobEdit() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { currentCompany, user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [location, setLocation] = useState('');
  const [salaryRange, setSalaryRange] = useState('');
  const [status, setStatus] = useState<JobStatus>('OPEN');

  const jobQuery = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => getJob(jobId ?? ''),
    enabled: Boolean(jobId),
  });

  useEffect(() => {
    if (jobQuery.data) {
      setTitle(jobQuery.data.title);
      setDescription(jobQuery.data.description ?? '');
      setRequiredSkills(jobQuery.data.required_skills.join(', '));
      setExperienceLevel(jobQuery.data.experience_level ?? '');
      setLocation(jobQuery.data.location ?? '');
      setSalaryRange(jobQuery.data.salary_range ?? '');
      setStatus(jobQuery.data.status);
    }
  }, [jobQuery.data]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!currentCompany || !user) {
        throw new Error('Workspace not ready');
      }

      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        required_skills: requiredSkills
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean),
        experience_level: experienceLevel.trim() || null,
        location: location.trim() || null,
        salary_range: salaryRange.trim() || null,
        status,
      };

      if (jobId) {
        return updateJob(jobId, payload);
      }
      return createJob(currentCompany.id, user.id, payload);
    },
    onSuccess: (job) => {
      toast({ title: 'Job saved', description: `${job.title} is ready.` });
      navigate('/jobs');
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to save job.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">Jobs</p>
              <h1 className="mt-2 text-3xl font-semibold text-foreground">
                {jobId ? 'Edit job' : 'Create job'}
              </h1>
              <p className="mt-3 text-muted-foreground">
                Capture role requirements and keep hiring aligned.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link to="/jobs">Back to jobs</Link>
            </Button>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
            className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm"
          >
            <div className="space-y-2">
              <Label htmlFor="title">Job title</Label>
              <Input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Senior Recruiter"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe responsibilities, outcomes, and team context."
                rows={5}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="skills">Required skills</Label>
              <Input
                id="skills"
                value={requiredSkills}
                onChange={(event) => setRequiredSkills(event.target.value)}
                placeholder="Sourcing, stakeholder management, ATS"
              />
              <p className="text-xs text-muted-foreground">Separate skills with commas.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="experience">Experience level</Label>
                <Input
                  id="experience"
                  value={experienceLevel}
                  onChange={(event) => setExperienceLevel(event.target.value)}
                  placeholder="5+ years"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Remote or New York, NY"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="salary">Salary range</Label>
                <Input
                  id="salary"
                  value={salaryRange}
                  onChange={(event) => setSalaryRange(event.target.value)}
                  placeholder="$90k-$120k"
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(value) => setStatus(value as JobStatus)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusOptions.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" className="btn-hero" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : 'Save job'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
