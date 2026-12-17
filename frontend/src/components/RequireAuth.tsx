import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types/user';
import Layout from './Layout';

type Props = {
  /** Rol necesario; sin él basta con haber iniciado sesión. */
  role?: Role;
  children: ReactNode;
};

/**
 * Protege una página en el frontend: sin sesión, manda al login y vuelve aquí después. Es solo
 * comodidad para el usuario; la protección real está en el backend, que rechaza la petición.
 */
export default function RequireAuth({ role, children }: Props) {
  const { ready, user } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <Layout>
        <p role="status">Loading…</p>
      </Layout>
    );
  }
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (role && user.role !== role) {
    return (
      <Layout>
        <p role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
          This page is only for admins.
        </p>
      </Layout>
    );
  }
  return children;
}
