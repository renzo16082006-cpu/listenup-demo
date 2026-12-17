import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './client';
import { getAuthState, setSession } from './session';

const USER = { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' as const };

function json(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), { status });
}

/** Simula el backend: `/api/auth/refresh` responde `refresh`; el resto, por orden, `responses`. */
function fakeBackend(refresh: Response, ...responses: Response[]) {
  const fetchMock = vi.fn((path: string) =>
    Promise.resolve(path === '/api/auth/refresh' ? refresh : responses.shift()!),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function authHeader(call: unknown[]) {
  return (call[1] as RequestInit).headers as Record<string, string>;
}

describe('apiFetch', () => {
  beforeEach(() => setSession({ accessToken: 'old-token', user: USER }));

  it('sends the access token', async () => {
    const fetchMock = fakeBackend(json(500), json(200, { ok: true }));

    await apiFetch('/api/progress/me');

    expect(authHeader(fetchMock.mock.calls[0])).toEqual({ Authorization: 'Bearer old-token' });
  });

  it('refreshes an expired token once and repeats the request', async () => {
    const fetchMock = fakeBackend(
      json(200, { accessToken: 'new-token', user: USER }),
      json(401),
      json(200, { clipsCompleted: 3 }),
    );

    await expect(apiFetch('/api/progress/me')).resolves.toEqual({ clipsCompleted: 3 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(authHeader(fetchMock.mock.calls[2])).toEqual({ Authorization: 'Bearer new-token' });
  });

  it('signs out when the session cannot be refreshed', async () => {
    fakeBackend(json(401), json(401, { detail: 'Expired' }));

    await expect(apiFetch('/api/progress/me')).rejects.toMatchObject({ status: 401 });
    expect(getAuthState().user).toBeNull();
  });

  it('shares one refresh between requests that fail at the same time', async () => {
    const fetchMock = fakeBackend(
      json(200, { accessToken: 'new-token', user: USER }),
      json(401),
      json(401),
      json(200, {}),
      json(200, {}),
    );

    await Promise.all([apiFetch('/api/a'), apiFetch('/api/b')]);

    const refreshes = fetchMock.mock.calls.filter(([path]) => path === '/api/auth/refresh');
    expect(refreshes).toHaveLength(1);
  });

  it('does not try to refresh for a guest', async () => {
    setSession(null);
    const fetchMock = fakeBackend(
      json(200),
      json(401, { detail: 'Sign in to practice this clip' }),
    );

    await expect(apiFetch('/api/clips/1/check')).rejects.toThrow('Sign in to practice this clip');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
