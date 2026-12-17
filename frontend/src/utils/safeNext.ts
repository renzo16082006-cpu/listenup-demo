/**
 * Solo se vuelve a rutas internas ("/progress"), nunca a otra web ("//evil.com" o "https://..."):
 * si no, un enlace de login podría redirigir a una página falsa.
 */
export function safeNext(next: string | null): string {
  // "/\evil.com" también vale: los navegadores tratan "\" como "/".
  return next && /^\/(?![/\\])/.test(next) ? next : '/';
}
