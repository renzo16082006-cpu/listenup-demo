import type { AdminClip, ClipInput, Collection, CollectionInput, Page } from '../types/clip';
import { apiFetch } from './client';

/** Llamadas del panel de administración. El backend exige que el usuario tenga el rol ADMIN. */

/** `timingReviewed`: sin indicar = todos; `false` = tiempos pendientes; `true` = revisados. */
export function fetchAdminClips(page: number, timingReviewed?: boolean): Promise<Page<AdminClip>> {
  const filter = timingReviewed === undefined ? '' : `&timingReviewed=${timingReviewed}`;
  return apiFetch(`/api/admin/clips?page=${page}${filter}`);
}

export function createClip(clip: ClipInput): Promise<AdminClip> {
  return apiFetch('/api/admin/clips', { method: 'POST', body: clip });
}

export function updateClip(id: number, clip: ClipInput): Promise<AdminClip> {
  return apiFetch(`/api/admin/clips/${id}`, { method: 'PUT', body: clip });
}

export function deleteClip(id: number): Promise<void> {
  return apiFetch(`/api/admin/clips/${id}`, { method: 'DELETE' });
}

export function createCollection(collection: CollectionInput): Promise<Collection> {
  return apiFetch('/api/admin/collections', { method: 'POST', body: collection });
}

export function updateCollection(id: number, collection: CollectionInput): Promise<Collection> {
  return apiFetch(`/api/admin/collections/${id}`, {
    method: 'PUT',
    body: collection,
  });
}

export function deleteCollection(id: number): Promise<void> {
  return apiFetch(`/api/admin/collections/${id}`, { method: 'DELETE' });
}
