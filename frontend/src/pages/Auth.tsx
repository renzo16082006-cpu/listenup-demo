import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { login } from '../api/auth';
import ErrorMessage from '../components/ErrorMessage';
import GuestButton from '../components/GuestButton';
import Layout from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { safeNext } from '../utils/safeNext';

/** Secciones que piden sesión, por el principio de su dirección. */
const MEMBER_SECTIONS: Record<string, string> = {
  '/grammar': 'Grammar',
  '/sounds': 'Sounds',
  '/exam': 'The exam',
  '/cards': 'Cards',
  '/vocabulary': 'My words',
  '/review': 'Review',
  '/progress': 'Your progress',
};

/**
 * Página de entrada (`/login`). En la demo no hay registro: lo principal es entrar como invitado
 * con un clic; el formulario de email y contraseña es solo para la cuenta del dueño.
 */
export default function Auth() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const submit = useMutation({ mutationFn: () => login({ email, password }) });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    submit.mutate();
  }

  // Con sesión iniciada (también justo después de entrar) se vuelve a `next`.
  if (user) {
    return <Navigate to={next} replace />;
  }

  // Si viene de una sección que pide sesión, se dice cuál.
  const needsAccount = Object.entries(MEMBER_SECTIONS).find(([path]) => next.startsWith(path))?.[1];

  return (
    <Layout>
      <div className="mx-auto mt-4 flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-slate-200 bg-surface p-6 shadow-xl shadow-slate-200/60 sm:p-8">
        {needsAccount && (
          <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
            {needsAccount} needs a session. Try it as a guest: it takes one click.
          </p>
        )}
        <div className="flex flex-col gap-3 text-center">
          <h1 className="text-2xl font-bold">Try ListenUp</h1>
          <p className="text-sm text-slate-600">
            No email and no password. Everything you do as a guest is deleted after 24 hours.
          </p>
          <GuestButton next={next} className="button button-primary py-2.5" />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 border-t border-slate-200 pt-6"
          aria-labelledby="owner-sign-in"
        >
          <h2 id="owner-sign-in" className="text-center text-sm font-medium text-slate-600">
            Owner sign in
          </h2>
          <div>
            <label htmlFor="auth-email" className="field-label">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              className="field-input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="field-label">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={72}
                required
                className="field-input pr-16"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                aria-controls="auth-password"
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 cursor-pointer px-3 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="animate-fade-in empty:hidden">
            <ErrorMessage error={submit.error} />
          </div>

          <button type="submit" className="button py-2.5" disabled={submit.isPending}>
            {submit.isPending && (
              <span
                aria-hidden="true"
                className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700"
              />
            )}
            {submit.isPending ? 'Please wait…' : 'Sign in'}
          </button>
        </form>
      </div>
    </Layout>
  );
}
