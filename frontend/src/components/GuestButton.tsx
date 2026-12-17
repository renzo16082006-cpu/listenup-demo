import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { guest } from '../api/auth';
import ErrorMessage from './ErrorMessage';

type Props = {
  /** Página a la que ir después de entrar. */
  next?: string;
  className?: string;
};

/**
 * "Try it as a guest": entra con un clic, sin email ni contraseña. El servidor crea una cuenta
 * temporal (rol normal) que se borra a las 24 horas.
 */
export default function GuestButton({ next = '/', className = 'button button-primary' }: Props) {
  const navigate = useNavigate();
  const start = useMutation({ mutationFn: guest, onSuccess: () => navigate(next) });

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        className={className}
        disabled={start.isPending}
        onClick={() => start.mutate()}
      >
        {start.isPending ? 'Getting ready…' : 'Try it as a guest'}
      </button>
      {start.isError && <ErrorMessage error={start.error} />}
    </div>
  );
}
