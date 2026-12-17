import type { CheckToken, TokenStatus } from '../types/clip';
import { Icon } from './Icon';

type Style = {
  /** Explicación corta: se usa en la leyenda y la leen los lectores de pantalla. */
  label: string;
  icon: string;
  color: string;
  /** Subrayado o tachado que distingue el estado sin depender del color. */
  decoration: string;
};

/**
 * Cada estado se distingue por color y, además, por icono y subrayado o tachado, para que la
 * corrección se entienda aunque no se distingan bien los colores.
 */
export const STYLES: Record<TokenStatus, Style> = {
  CORRECT: { label: 'Correct', icon: '✓', color: 'text-emerald-800', decoration: '' },
  MISSPELLED: {
    label: 'Almost right',
    icon: '≈',
    color: 'text-orange-800',
    decoration: 'underline decoration-wavy',
  },
  WRONG: {
    label: 'Wrong word',
    icon: '✕',
    color: 'text-red-800',
    decoration: 'underline decoration-double',
  },
  MISSING: {
    label: 'Missing word',
    icon: '∅',
    color: 'text-slate-500',
    decoration: 'line-through',
  },
  EXTRA: { label: 'Extra word', icon: '+', color: 'text-red-800', decoration: 'line-through' },
};

const GAP = '____';

function tokenText(token: CheckToken): string {
  if (token.status === 'MISSING') {
    return token.expected ?? GAP;
  }
  return token.text ?? '';
}

/** La palabra correcta se enseña al lado solo cuando el usuario escribió otra distinta. */
function correction(token: CheckToken): string | undefined {
  const wroteSomethingElse = token.status === 'MISSPELLED' || token.status === 'WRONG';
  return wroteSomethingElse ? token.expected : undefined;
}

export default function DiffView({ tokens }: { tokens: CheckToken[] }) {
  const usedStatuses = (Object.keys(STYLES) as TokenStatus[]).filter((status) =>
    tokens.some((token) => token.status === status),
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap gap-x-2 gap-y-1 text-lg leading-relaxed" aria-label="Correction">
        {tokens.map((token, index) => {
          const style = STYLES[token.status];
          return (
            <span key={index} className="whitespace-nowrap">
              <span className={`font-medium ${style.color} ${style.decoration}`}>
                {tokenText(token)}
              </span>
              {token.status !== 'CORRECT' && (
                <sup className={style.color} aria-hidden="true">
                  {style.icon}
                </sup>
              )}
              <span className="sr-only"> ({style.label})</span>
              {correction(token) && (
                <span className="text-emerald-800">
                  {' '}
                  <Icon name="arrowRight" className="size-3.5" />
                  <span className="sr-only">should be</span> {correction(token)}
                </span>
              )}
            </span>
          );
        })}
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label="Legend">
        {usedStatuses.map((status) => (
          <li key={status}>
            <span className={`font-semibold ${STYLES[status].color}`}>
              {STYLES[status].icon} {STYLES[status].label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
