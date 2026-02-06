import { describe, it, expect, vi, beforeEach } from 'vitest';
import { deleteCandidate, updateCandidate } from '@/lib/api/candidates';

const updateMock = vi.fn();
const deleteMock = vi.fn();
const selectMock = vi.fn();
const singleMock = vi.fn();
const eqMock = vi.fn();
const fromMock = vi.fn();

const buildQuery = () => ({
  update: updateMock.mockReturnThis(),
  delete: deleteMock.mockReturnThis(),
  select: selectMock.mockReturnThis(),
  single: singleMock,
  eq: eqMock.mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
});

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}));

describe('candidates api', () => {
  beforeEach(() => {
    updateMock.mockReset();
    deleteMock.mockReset();
    selectMock.mockReset();
    singleMock.mockReset();
    eqMock.mockReset();
    fromMock.mockReset();
  });

  it('updates candidate status for pipeline transitions', async () => {
    const candidate = {
      id: 'candidate-1',
      company_id: 'company-1',
      job_id: null,
      added_by: 'user-1',
      name: 'Jordan Lee',
      email: null,
      phone: null,
      status: 'INTERVIEW',
      cv_bucket: null,
      cv_path: null,
      cv_filename: null,
      cv_mime_type: null,
      cv_size_bytes: null,
      ai_summary: null,
      ai_score: null,
      extracted_skills: [],
      extracted_experience: null,
      extracted_education: null,
      match_score: null,
      match_reasons: null,
      notes: null,
      created_at: '',
      updated_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: candidate, error: null });

    const result = await updateCandidate('candidate-1', { status: 'INTERVIEW' });

    expect(result).toEqual(candidate);
    expect(fromMock).toHaveBeenCalledWith('candidates');
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'INTERVIEW',
      })
    );
    expect(eqMock).toHaveBeenCalledWith('id', 'candidate-1');
  });

  it('deletes a candidate by id', async () => {
    const query = buildQuery();
    fromMock.mockReturnValue(query);
    eqMock.mockResolvedValue({ error: null });

    await deleteCandidate('candidate-1');

    expect(fromMock).toHaveBeenCalledWith('candidates');
    expect(deleteMock).toHaveBeenCalled();
    expect(eqMock).toHaveBeenCalledWith('id', 'candidate-1');
  });
});
