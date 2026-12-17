// Aplica el modo oscuro antes de pintar la página (si no, se vería un destello blanco).
// Mismo criterio que ThemeToggle: el tema guardado o, si no hay, el del sistema.
// Va en un archivo aparte y no dentro de index.html: la CSP de nginx no deja ejecutar scripts en línea.
try {
  var saved = localStorage.getItem('theme');
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  if (dark) document.documentElement.classList.add('dark');
} catch {
  // Sin acceso a localStorage la página empieza en modo claro.
}
