import { useSyncExternalStore } from 'react';

/** Idioma de las explicaciones (reglas, correcciones, fichas de sonidos). La interfaz va en inglés. */
export type ExplanationLanguage = 'es' | 'en';

const KEY = 'listenup:explanations';
const listeners = new Set<() => void>();

function read(): ExplanationLanguage {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'es';
  } catch {
    return 'es';
  }
}

let current = read();

/** Cambia el idioma de las explicaciones en toda la app (y lo recuerda en este navegador). */
export function setExplanationLanguage(language: ExplanationLanguage) {
  current = language;
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Sin almacenamiento, vale para esta visita.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Español (por defecto) o inglés; todos los componentes que lo usan cambian a la vez. */
export function useExplanationLanguage(): ExplanationLanguage {
  return useSyncExternalStore(subscribe, () => current);
}
