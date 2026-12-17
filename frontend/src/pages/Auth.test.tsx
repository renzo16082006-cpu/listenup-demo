import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setSession } from '../api/session';
import RequireAuth from '../components/RequireAuth';
import Auth from './Auth';

const USER = { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' as const };

function renderAt(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/welcome" element={<p>Welcome page</p>} />
          <Route path="/login" element={<Auth />} />
          <Route
            path="/progress"
            element={
              <RequireAuth>
                <p>Progress page</p>
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth role="ADMIN">
                <p>Admin page</p>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function type(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function answerLoginWith(status: number, body: unknown) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('sign in and protected pages', () => {
  beforeEach(() => setSession(null));

  it('sends guests to the sign in page and back after signing in', async () => {
    const fetchMock = answerLoginWith(200, { accessToken: 'token', user: USER });
    renderAt('/progress');

    type(/email/i, 'ana@example.com');
    type(/password/i, 'secret-password');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Progress page')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', expect.anything());
  });

  it('shows the error when the password is wrong', async () => {
    answerLoginWith(401, { detail: 'Wrong email or password' });
    renderAt('/login');

    type(/email/i, 'ana@example.com');
    type(/password/i, 'wrong-password');
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password');
  });

  it('never redirects to another website after signing in', () => {
    setSession({ accessToken: 'token', user: USER });

    renderAt('/login?next=//evil.example.com');

    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('enters as a guest with one click and goes back to the page it asked for', async () => {
    const guest = { ...USER, displayName: 'Guest', guest: true };
    const fetchMock = answerLoginWith(201, { accessToken: 'token', user: guest });
    renderAt('/progress');

    fireEvent.click(screen.getByRole('button', { name: 'Try it as a guest' }));

    expect(await screen.findByText('Progress page')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/guest',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('shows why a guest could not get in', async () => {
    answerLoginWith(429, { detail: 'Too many guest sessions from this network.' });
    renderAt('/login');

    fireEvent.click(screen.getByRole('button', { name: 'Try it as a guest' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Too many guest sessions');
  });

  it('has no way to create an account', () => {
    renderAt('/login');

    expect(screen.queryByRole('link', { name: /sign up/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Owner sign in' })).toBeInTheDocument();
  });

  it('keeps guests out of the admin panel', () => {
    setSession({ accessToken: 'token', user: { ...USER, guest: true } });

    renderAt('/admin');

    expect(screen.getByRole('alert')).toHaveTextContent('only for admins');
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });

  it('keeps normal users out of the admin panel', () => {
    setSession({ accessToken: 'token', user: USER });

    renderAt('/admin');

    expect(screen.getByRole('alert')).toHaveTextContent('only for admins');
    expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
  });
});
