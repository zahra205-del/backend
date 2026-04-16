import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PrivateRoute from './PrivateRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const renderPrivateRoute = (authState, allowedRoles = ['admin']) => {
  useAuth.mockReturnValue(authState);

  return render(
    <MemoryRouter initialEntries={['/secure']}>
      <Routes>
        <Route
          path="/secure"
          element={(
            <PrivateRoute allowedRoles={allowedRoles}>
              <div>Private content</div>
            </PrivateRoute>
          )}
        />
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/register" element={<div>Face enrollment page</div>} />
      </Routes>
    </MemoryRouter>
  );
};

describe('PrivateRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users to login', () => {
    renderPrivateRoute({ token: null, user: null, pendingFaceEnrollment: false });
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('redirects pending enrollment users to register', () => {
    renderPrivateRoute({
      token: 'token',
      user: { id: 1, role: 'admin' },
      pendingFaceEnrollment: true,
    });

    expect(screen.getByText('Face enrollment page')).toBeInTheDocument();
  });

  it('renders protected content for authorized roles', () => {
    renderPrivateRoute({
      token: 'token',
      user: { id: 1, role: 'admin' },
      pendingFaceEnrollment: false,
    });

    expect(screen.getByText('Private content')).toBeInTheDocument();
  });
});
