import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Invite } from '@/types/database';
import {
  createInvite,
  resendInvite,
  revokeInvite,
  updateInviteStatus,
} from '@/lib/api/invites';

const insertMock = vi.fn();
const updateMock = vi.fn();
const selectMock = vi.fn();
const singleMock = vi.fn();
const eqMock = vi.fn();
const fromMock = vi.fn();

const buildQuery = () => ({
  insert: insertMock.mockReturnThis(),
  update: updateMock.mockReturnThis(),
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

describe('invites api', () => {
  beforeEach(() => {
    insertMock.mockReset();
    updateMock.mockReset();
    selectMock.mockReset();
    singleMock.mockReset();
    eqMock.mockReset();
    fromMock.mockReset();
  });

  it('updates invite status by id', async () => {
    const invite: Invite = {
      id: 'invite-1',
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
      status: 'REVOKED',
      token: 'token-1',
      expires_at: '',
      accepted_at: null,
      created_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: invite, error: null });

    const result = await updateInviteStatus('invite-1', 'REVOKED');

    expect(result).toEqual(invite);
    expect(fromMock).toHaveBeenCalledWith('invites');
    expect(updateMock).toHaveBeenCalledWith({ status: 'REVOKED' });
    expect(eqMock).toHaveBeenCalledWith('id', 'invite-1');
  });

  it('revokes an invite', async () => {
    const invite: Invite = {
      id: 'invite-1',
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
      status: 'REVOKED',
      token: 'token-1',
      expires_at: '',
      accepted_at: null,
      created_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: invite, error: null });

    const result = await revokeInvite('invite-1');

    expect(result).toEqual(invite);
    expect(updateMock).toHaveBeenCalledWith({ status: 'REVOKED' });
  });

  it('resends an invite by revoking old and creating new token', async () => {
    const oldInvite: Invite = {
      id: 'invite-1',
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
      status: 'PENDING',
      token: 'token-1',
      expires_at: '',
      accepted_at: null,
      created_at: '',
    };
    const revokedInvite = { ...oldInvite, status: 'REVOKED' };
    const newInvite = { ...oldInvite, id: 'invite-2', token: 'token-2' };

    const revokeQuery = buildQuery();
    const createQuery = buildQuery();
    fromMock.mockReturnValueOnce(revokeQuery).mockReturnValueOnce(createQuery);
    singleMock.mockResolvedValueOnce({ data: revokedInvite, error: null });
    singleMock.mockResolvedValueOnce({ data: newInvite, error: null });

    const result = await resendInvite(oldInvite, 'user-1');

    expect(result).toEqual(newInvite);
    expect(updateMock).toHaveBeenCalledWith({ status: 'REVOKED' });
    expect(insertMock).toHaveBeenCalledWith({
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
    });
  });

  it('creates a new invite', async () => {
    const invite: Invite = {
      id: 'invite-1',
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
      status: 'PENDING',
      token: 'token-1',
      expires_at: '',
      accepted_at: null,
      created_at: '',
    };

    const query = buildQuery();
    fromMock.mockReturnValue(query);
    singleMock.mockResolvedValue({ data: invite, error: null });

    const result = await createInvite('company-1', 'user-1', 'person@company.com', 'RECRUITER');

    expect(result).toEqual(invite);
    expect(insertMock).toHaveBeenCalledWith({
      company_id: 'company-1',
      invited_by: 'user-1',
      email: 'person@company.com',
      role: 'RECRUITER',
    });
  });
});
