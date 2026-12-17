import { useSyncExternalStore } from 'react';
import { HeaderIcon, ICON_BUTTON, IconLabel } from './HeaderIcon';

/** El aviso que da el navegador (Chrome, Edge, Android) cuando la web se puede instalar. */
type InstallPrompt = Event & { prompt: () => Promise<void> };

let deferred: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// El navegador avisa una sola vez y pronto, a veces antes de que se pinte el menú: se guarda aquí.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * "Install app" en el menú, solo cuando el navegador permite instalar ListenUp (no sale si ya está
 * instalada, ni en Safari, donde se hace con Compartir → Añadir a pantalla de inicio).
 */
export default function InstallButton() {
  const prompt = useSyncExternalStore(subscribe, () => deferred);
  if (!prompt) return null;

  return (
    <button
      type="button"
      className={ICON_BUTTON}
      aria-label="Install app"
      title="Install app"
      onClick={async () => {
        await prompt.prompt();
        // El aviso solo sirve una vez, se instale o no.
        deferred = null;
        notify();
      }}
    >
      <HeaderIcon name="install" />
      <IconLabel>Install app</IconLabel>
    </button>
  );
}
