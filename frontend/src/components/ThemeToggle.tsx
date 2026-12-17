import { useState } from 'react';
import { HeaderIcon, ICON_BUTTON, IconLabel } from './HeaderIcon';

type Theme = 'light' | 'dark';

/** Clave en localStorage. index.html la lee antes de pintar para no parpadear en blanco. */
const STORAGE_KEY = 'theme';

/** El tema guardado o, si no hay (o el navegador no deja leerlo), el del sistema. */
function currentTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // Navegación privada o almacenamiento bloqueado: se usa el tema del sistema.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Botón de la cabecera que cambia entre modo claro y oscuro y recuerda la elección. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';

  function toggle() {
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sin almacenamiento el cambio dura hasta recargar, que es suficiente.
    }
    setTheme(next);
  }

  return (
    <button
      type="button"
      // En el móvil, una fila con texto; en el ordenador, la luna o el sol.
      className={ICON_BUTTON}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={toggle}
    >
      <HeaderIcon name={theme === 'dark' ? 'sun' : 'moon'} />
      <IconLabel>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</IconLabel>
    </button>
  );
}
