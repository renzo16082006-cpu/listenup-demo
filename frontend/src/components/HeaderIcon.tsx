import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/**
 * Botones de ajustes de la cabecera: en el móvil, una fila con texto como los enlaces; en el
 * ordenador, un icono redondo (el nombre sale al pasar el ratón y lo leen los lectores de pantalla).
 */
export const ICON_BUTTON =
  'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2.5 text-left text-base font-medium text-slate-600 transition-colors duration-200 hover:bg-slate-100 hover:text-slate-900 lg:size-9 lg:justify-center lg:rounded-full lg:p-0';

/** El texto del botón: visible en el móvil, solo para lectores de pantalla en el ordenador. */
export function IconLabel({ children }: { children: ReactNode }) {
  return <span className="lg:sr-only">{children}</span>;
}

/** Icono de línea de la cabecera; solo en el ordenador. */
export function HeaderIcon({ name }: { name: IconName }) {
  return <Icon name={name} className="size-5 max-lg:hidden" />;
}
