import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactElement } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from '@/components/ProtectedRoute';

const useAuthMock = vi.fn();

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => useAuthMock(),
}));

const renderWithRoute = (element: ReactElement, initialEntries = ['/private']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/signin" element={<div>Sign in</div>} />
        <Route path="/onboarding" element={<div>Onboarding</div>} />
        <Route path="/private" element={element} />
      </Routes>
    </MemoryRouter>
  );
};

describe('ProtectedRoute', () => {
  beforeEach(() => {
    useAuthMock.mockReset();
  });

  it('renders a loading state while auth is loading', () => {
    useAuthMock.mockReturnValue({
      user: null,
      loading: true,
      companiesLoading: false,
      currentCompany: null,
    });

    renderWithRoute(
      <ProtectedRoute>
        <div>Private</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects unauthenticated users to sign in', () => {
    useAuthMock.mockReturnValue({
      user: null,
      loading: false,
      companiesLoading: false,
      currentCompany: null,
    });

    renderWithRoute(
      <ProtectedRoute>
        <div>Private</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Sign in')).toBeInTheDocument();
  });

  it('redirects authenticated users without a company to onboarding', () => {
    useAuthMock.mockReturnValue({
      user: { id: 'user-1' },
      loading: false,
      companiesLoading: false,
      currentCompany: null,
    });

    renderWithRoute(
      <ProtectedRoute>
        <div>Private</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Onboarding')).toBeInTheDocument();
  });

  it('renders children when authenticated and company is set', () => {
    useAuthMock.mockReturnValue({
      user: { id: 'user-1' },
      loading: false,
      companiesLoading: false,
      currentCompany: { id: 'company-1', name: 'Acme', slug: 'acme', logo_url: null, created_by: null, created_at: '', updated_at: '' },
    });

    renderWithRoute(
      <ProtectedRoute>
        <div>Private</div>
      </ProtectedRoute>
    );

    expect(screen.getByText('Private')).toBeInTheDocument();
  });
});
