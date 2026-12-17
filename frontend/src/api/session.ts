import type { AuthResponse, User } from '../types/user';

/**
 * Sesión del usuario, guardada solo en memoria (nunca en localStorage, donde un script inyectado
 * podría leerla). Al recargar la página se pierde el access token, y se recupera pidiendo uno nuevo
 * con el refresh token, que vive en una cookie httpOnly que JavaScript no puede leer.
 *
 * Es un pequeño "store": los componentes lo leen con `useAuth()` (useSyncExternalStore) y se
 * vuelven a pintar cuando cambia.
 */
export type AuthState = {
  /** `false` hasta saber si había una sesión abierta (la primera llamada a refresh). */
  ready: boolean;
  user: User | null;
  accessToken: string | null;
};

let state: AuthState = { ready: false, user: null, accessToken: null };
const listeners = new Set<() => void>();
let pendingRefresh: Promise<boolean> | null = null;

export function getAuthState(): AuthState {
  return state;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setSession(session: AuthResponse | null) {
  state = { ready: true, user: session?.user ?? null, accessToken: session?.accessToken ?? null };
  listeners.forEach((listener) => listener());
}

/**
 * Pide un access token nuevo con la cookie del refresh token. Si ya hay una petición en marcha,
 * reutiliza esa: cada refresh token solo vale una vez, así que dos refresh a la vez cerrarían la
 * sesión (el segundo llegaría con un token ya usado).
 */
export function refreshSession(): Promise<boolean> {
  pendingRefresh ??= fetch('/api/auth/refresh', { method: 'POST' })
    .then(async (response) => {
      setSession(response.ok ? await response.json() : null);
      return response.ok;
    })
    .catch(() => {
      // Sin conexión no se sabe si la sesión sigue viva: se deja como estaba.
      state = { ...state, ready: true };
      listeners.forEach((listener) => listener());
      return false;
    })
    .finally(() => {
      pendingRefresh = null;
    });
  return pendingRefresh;
}
