import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Props = {
  /** El dibujo: el icono de la sección dentro de un círculo, con dos destellos. */
  icon: IconName;
  title: string;
  children: ReactNode;
  /** Qué hacer ahora (un enlace o un botón). */
  action?: ReactNode;
};

/** Pantalla vacía amable: un dibujo sencillo de línea, qué pasa y qué hacer después. */
export default function EmptyState({ icon, title, children, action }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center">
      <div aria-hidden="true" className="relative mb-1 animate-pop">
        <span className="flex size-20 items-center justify-center rounded-full bg-blue-50 text-blue-800">
          <Icon name={icon} className="size-9" />
        </span>
        <Icon name="sparkle" className="absolute -top-1 -right-2 size-6 text-amber-500" />
        <Icon name="sparkle" className="absolute bottom-1 -left-3 size-4 text-amber-400" />
      </div>
      <h2 className="text-2xl">{title}</h2>
      <div className="max-w-sm text-slate-600">{children}</div>
      {action}
    </div>
  );
}
