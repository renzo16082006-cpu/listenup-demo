import type { Collection } from '../types/clip';
import { apiFetch } from './client';

export function fetchCollections(): Promise<Collection[]> {
  return apiFetch<Collection[]>('/api/collections');
}
