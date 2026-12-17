import type { AuthResponse } from '../types/user';
import { apiFetch } from './client';
import { setSession } from './session';

export type LoginInput = { email: string; password: string };

/** Entra como invitado: cuenta temporal que el servidor borra a las 24 horas. */
export async function guest(): Promise<void> {
  setSession(await apiFetch<AuthResponse>('/api/auth/guest', { method: 'POST' }));
}

export async function login(input: LoginInput): Promise<void> {
  setSession(await apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', body: input }));
}

/** Aunque el servidor no responda, la sesión se cierra en este navegador. */
export async function logout(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } finally {
    setSession(null);
  }
}
