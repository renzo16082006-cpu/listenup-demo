import GuestButton from './GuestButton';
import { Typed } from './Typewriter';
import { Icon } from './Icon';

const BENEFITS = [
  'Every scene, not just the demo',
  'A daily streak and XP to keep you going',
  'The scenes you miss come back to review after 1, 3, 7 and 14 days',
  'Your own list of new words with their translation',
  'Your best grammar scores and weekly progress',
];

type Props = {
  /** Página a la que volver después de crear la cuenta o entrar. */
  next?: string;
  title?: string;
};

/** Qué se gana entrando como invitado, con el botón para hacerlo. */
export default function AccountPitch({ next, title = 'Try everything as a guest' }: Props) {
  return (
    <section
      className="flex flex-col gap-4 rounded-xl bg-slate-50 p-5 ring-1 ring-slate-200"
      aria-label={title}
    >
      <h2 className="text-xl">
        <Typed text={title} speed={40} />
      </h2>
      <ul className="flex flex-col gap-2 text-sm">
        {BENEFITS.map((benefit) => (
          <li key={benefit} className="flex gap-2">
            <Icon name="check" className="mt-0.5 size-4 text-emerald-600" />
            <span>
              <Typed text={benefit} />
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-600">
        <Typed text="One click, no email and no password. A guest is deleted after 24 hours." />
      </p>
      <div className="flex flex-wrap gap-2">
        <GuestButton next={next} />
      </div>
    </section>
  );
}
