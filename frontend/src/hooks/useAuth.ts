import { useSyncExternalStore } from 'react';
import { getAuthState, subscribe } from '../api/session';

/** Usuario con sesión iniciada (o `null`) y si ya se sabe si la hay. */
export function useAuth() {
  const { ready, user } = useSyncExternalStore(subscribe, getAuthState);
  return { ready, user };
}
