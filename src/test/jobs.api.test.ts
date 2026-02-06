import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createJob, deleteJob, updateJob } from '@/lib/api/jobs';

const insertMock = vi.fn();
const updateMock = vi.fn();
const deleteMock = vi.fn();
const selectMock = vi.fn();
const singleMock = vi.fn();
const eqMock = vi.fn();
const fromMock = vi.fn();

const buildQuery = () => ({
  insert: insertMock.mockReturnThis(),
  update: updateMock.mockReturnThis(),
  delete: deleteMock.mockReturnThis(),
  select: selectMock.mockReturnThis(),
  single: singleMock,
  eq: eqMock.mockReturnThis(),
  order: vi.fn().mockReturnThis(),
});

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}));

describe('jobs api', () => {
  beforeEach(() => {
    insertMock.mockReset();
    updateMock.mockReset();
    deleteMock.mockReset();
    selectMock.mockReset();
    singleMock.mockReset();
    eqMock.mockReset();
    fromMock.mockReset();
  });

  it('creates a job with the expected payload', async () => {
    const job = {
      id: 'job-1',
      company_id: 'company-1',
      created_by: 'user-1',
      title: 'Recruiter',
      description: null,
      required_skills: ['Sourcing'],
      experience_level: null,
      location: null,
      salary_range: null,
      status: 'OPEN',
      created_at: '',
      updated_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: job, error: null });

    const result = await createJob('company-1', 'user-1', {
      title: 'Recruiter',
      required_skills: ['Sourcing'],
    });

    expect(result).toEqual(job);
    expect(fromMock).toHaveBeenCalledWith('jobs');
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        company_id: 'company-1',
        created_by: 'user-1',
        title: 'Recruiter',
      })
    );
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(singleMock).toHaveBeenCalled();
  });

  it('updates a job with the expected payload', async () => {
    const job = {
      id: 'job-1',
      company_id: 'company-1',
      created_by: 'user-1',
      title: 'Senior Recruiter',
      description: null,
      required_skills: ['Sourcing'],
      experience_level: null,
      location: null,
      salary_range: null,
      status: 'OPEN',
      created_at: '',
      updated_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: job, error: null });

    const result = await updateJob('job-1', {
      title: 'Senior Recruiter',
      required_skills: ['Sourcing'],
    });

    expect(result).toEqual(job);
    expect(fromMock).toHaveBeenCalledWith('jobs');
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Senior Recruiter',
      })
    );
    expect(eqMock).toHaveBeenCalledWith('id', 'job-1');
  });

  it('deletes a job by id', async () => {
    const query = buildQuery();
    fromMock.mockReturnValue(query);
    eqMock.mockResolvedValue({ error: null });

    await deleteJob('job-1');

    expect(fromMock).toHaveBeenCalledWith('jobs');
    expect(deleteMock).toHaveBeenCalled();
    expect(eqMock).toHaveBeenCalledWith('id', 'job-1');
  });
});
