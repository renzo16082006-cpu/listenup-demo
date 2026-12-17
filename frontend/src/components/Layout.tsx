import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { logout } from '../api/auth';
import { fetchDueWords } from '../api/vocabulary';
import { useAuth } from '../hooks/useAuth';
import ExplanationToggle from './ExplanationToggle';
import GuestButton from './GuestButton';
import { HeaderIcon, ICON_BUTTON, IconLabel } from './HeaderIcon';
import InstallButton from './InstallButton';
import ThemeToggle from './ThemeToggle';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  // En el móvil, filas altas y letra grande (fáciles de pulsar). En el ordenador, pastillas dentro
  // de cada grupo; la página en la que se está, en azul.
  `rounded-md px-3 py-2.5 text-base font-medium transition-colors duration-200 lg:rounded-full lg:px-3 lg:py-1 lg:text-sm ${
    isActive
      ? 'bg-blue-50 text-blue-800 lg:shadow-sm'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hover:bg-surface/60'
  }`;

/** Para practicar: abiertos a todos. Un dictado (`/practice/7`) cuenta como parte de Scenes. */
const PRACTICE_LINKS = [
  { to: '/clips', label: 'Scenes', also: '/practice' },
  { to: '/grammar', label: 'Grammar' },
  { to: '/sounds', label: 'Sounds' },
];

/** Lo de cada usuario: medirse, repasar y su progreso. */
const USER_LINKS = [
  { to: '/exams', label: 'Exams', also: '/exam' },
  { to: '/review', label: 'Review' },
  { to: '/mistakes', label: 'Mistakes' },
  { to: '/vocabulary', label: 'My words' },
  { to: '/cards', label: 'Cards' },
  { to: '/progress', label: 'Progress' },
];

/** Un grupo de enlaces: en el ordenador, una cápsula gris con sus pastillas dentro. */
const Group = ({ children, label }: { children: ReactNode; label: string }) => (
  <div
    role="group"
    aria-label={label}
    className="flex flex-col items-stretch gap-1 lg:flex-row lg:items-center lg:gap-0.5 lg:rounded-full lg:bg-slate-100 lg:p-1"
  >
    {children}
  </div>
);

/** Línea entre grupos en el menú del móvil (en el ordenador ya los separa la cápsula). */
const Divider = () => (
  <span aria-hidden="true" className="my-1 h-px w-full bg-slate-200 lg:hidden" />
);

type Props = {
  children: ReactNode;
  /**
   * Páginas anchas (la portada); el resto se lee mejor en una columna estrecha. `full`: todo el
   * ancho de la cabecera, para rejillas de tarjetas.
   */
  wide?: boolean | 'full';
};

/** Marco común de todas las páginas: cabecera con navegación, contenido y pie. */
export default function Layout({ children, wide = false }: Props) {
  const { ready, user } = useAuth();
  const queryClient = useQueryClient();
  const { pathname, search } = useLocation();
  // Al entrar o registrarse desde la cabecera se vuelve a la página en la que se estaba.
  const isAuthPage = pathname === '/login';
  const afterAuth = isAuthPage ? '' : `?next=${encodeURIComponent(pathname + search)}`;
  const width = wide === 'full' ? 'max-w-none' : wide ? 'max-w-5xl' : 'max-w-3xl';
  // En móvil y tablet los enlaces van plegados tras "Menu". Cada página monta su Layout, así que al
  // cambiar de página el menú vuelve a estar cerrado.
  const [menuOpen, setMenuOpen] = useState(false);
  // Las tarjetas que tocan hoy salen en el menú: así no se quedan escondidas.
  const due = useQuery({
    queryKey: ['vocabulary', 'due'],
    queryFn: fetchDueWords,
    enabled: user !== null,
    staleTime: 60_000,
    // Es solo un contador: si falla, no se insiste.
    retry: false,
  });
  const dueCards = user ? (due.data?.length ?? 0) : 0;

  async function signOut() {
    await logout();
    // Borra de la caché los datos del usuario (progreso...) para que no los vea el siguiente.
    queryClient.clear();
  }

  const navLink = (link: { to: string; label: string; also?: string }) => (
    <NavLink
      key={link.to}
      to={link.to}
      className={({ isActive }) =>
        linkClass({
          isActive: isActive || (link.also !== undefined && pathname.startsWith(link.also)),
        })
      }
    >
      {link.label}
      {link.to === '/cards' && dueCards > 0 && (
        <span
          className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums"
          aria-label={`${dueCards} to review`}
        >
          {dueCards}
        </span>
      )}
    </NavLink>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Con el teclado, el primer Tab ofrece saltarse el menú e ir directo a la página. */}
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-blue-700 px-4 py-2 font-medium text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {/* Con el menú del móvil abierto, fondo opaco: si no, se lee la página de detrás. */}
      <header
        className={`sticky top-0 z-10 border-b [@media(max-height:480px)]:static border-slate-200 backdrop-blur ${
          menuOpen ? 'bg-surface' : 'bg-surface/80'
        }`}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-lg font-bold tracking-tight">
            ListenUp
          </Link>
          <button
            type="button"
            className="button lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="main-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <nav
            id="main-menu"
            className={`${menuOpen ? 'flex' : 'hidden'} w-full flex-col items-stretch gap-1 lg:flex lg:w-auto lg:flex-1 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:pl-4`}
            aria-label="Main"
          >
            <div className="flex flex-col items-stretch gap-1 lg:flex-row lg:items-center lg:gap-2">
              <Group label="Practice">{PRACTICE_LINKS.map(navLink)}</Group>
              {user && (
                <>
                  <Divider />
                  <Group label="Your learning">{USER_LINKS.map(navLink)}</Group>
                </>
              )}
            </div>
            <Divider />
            <div className="flex flex-col items-stretch gap-1 lg:flex-row lg:items-center lg:gap-1">
              {user?.role === 'ADMIN' && (
                <NavLink to="/admin" className={linkClass}>
                  Admin
                </NavLink>
              )}
              <ExplanationToggle />
              <ThemeToggle />
              <InstallButton />
              <Link to="/welcome" className={ICON_BUTTON} aria-label="Guide" title="Guide">
                <HeaderIcon name="help" />
                <IconLabel>Guide</IconLabel>
              </Link>
              {ready && !user && (
                <>
                  <NavLink to={`/login${afterAuth}`} className={linkClass}>
                    Sign in
                  </NavLink>
                  {!isAuthPage && (
                    <GuestButton
                      next={pathname + search}
                      className="button button-primary mt-2 lg:mt-0 lg:ml-1"
                    />
                  )}
                </>
              )}
              {user && (
                <button
                  type="button"
                  className={ICON_BUTTON}
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={signOut}
                >
                  <HeaderIcon name="signOut" />
                  <IconLabel>Sign out</IconLabel>
                </button>
              )}
            </div>
          </nav>
        </div>
      </header>
      {/* La clave hace que cada página nueva entre con la animación. */}
      <main
        id="main"
        // Para que "Skip to content" lleve el foco aquí.
        tabIndex={-1}
        key={pathname}
        className={`mx-auto flex w-full ${width} animate-fade-up flex-1 flex-col gap-6 px-4 py-8 focus:outline-none`}
      >
        {children}
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        ListenUp demo · Every scene is written for this demo and read aloud by your browser.
      </footer>
    </div>
  );
}
