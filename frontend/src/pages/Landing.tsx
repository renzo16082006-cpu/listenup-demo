import AccountPitch from '../components/AccountPitch';
import DemoClips from '../components/DemoClips';
import GuestButton from '../components/GuestButton';
import { Icon } from '../components/Icon';
import Layout from '../components/Layout';
import SeriesGrid from '../components/SeriesGrid';
import Typewriter, { TEXT_SPEED, Typed, TypingContext } from '../components/Typewriter';
import WordOfTheDayCard from '../components/WordOfTheDayCard';

/** Milisegundos por letra: los títulos se escriben más despacio que los párrafos. */
const HEADING_SPEED = 45;

const STEPS = [
  {
    title: 'Listen to a scene',
    text: 'A short everyday scene is read aloud and stops after each line.',
  },
  {
    title: 'Write what you hear',
    text: 'Type each line on its blanks: one dash per letter, with hints if you need them.',
  },
  {
    title: 'See every word corrected',
    text: 'Right, almost right, wrong or missing: every word is marked so you learn from it.',
  },
];

const FEATURES = [
  ['Everyday scenes', 'Short conversations written for this demo, with US and UK voices.'],
  ['Spaced review', 'The scenes you miss come back after 1, 3, 7 and 14 days.'],
  ['My words', 'Save new words with their translation while you practice.'],
  ['Grammar', 'Every verb tense, conditionals and modal verbs, explained in Spanish.'],
  ['Exam', 'A listening part and a grammar part, with an estimated level at the end.'],
  ['Your own pace', 'Replay a line as many times as you want or slow the voice down.'],
];

/**
 * Cómo se ve una frase en la app: sus huecos, uno por letra, con una palabra ya escrita. Es solo
 * una imagen (no se puede escribir): para probar de verdad está la escena demo de más abajo.
 */
function DictationPreview() {
  const words = [
    { text: 'Can', typed: true },
    { text: 'I', typed: true },
    { text: 'have', typed: true },
    { text: 'a', typed: true },
    { text: 'coffee,', typed: false },
    { text: 'please?', typed: false },
  ];
  return (
    <figure
      className="flex aspect-video w-full flex-col justify-between rounded-xl bg-[#0f172a] p-6 text-white shadow-2xl ring-1 shadow-slate-900/20 ring-black/10"
      aria-label="ListenUp in action: a line is read aloud and you type each word on its blanks"
    >
      <span className="self-start rounded bg-white/15 px-2 py-0.5 text-xs font-medium">
        Part 1 of 4 · At the café
      </span>
      <p className="text-center font-mono text-xl leading-loose sm:text-2xl">
        {words.map((word, index) => (
          <span key={index} className={word.typed ? 'text-white' : 'text-white/40'}>
            {word.typed ? word.text : word.text.replace(/[A-Za-z]/g, '_')}{' '}
          </span>
        ))}
      </p>
      <figcaption className="flex items-center gap-2 text-sm text-white/70">
        <Icon name="volume" /> Read aloud by your browser, one line at a time
      </figcaption>
    </figure>
  );
}

/** Portada para quien todavía no ha iniciado sesión: qué es ListenUp y cómo probarlo. */
export default function Landing() {
  return (
    // Dentro de la portada todo se escribe letra a letra (también las demos, las series...).
    <TypingContext.Provider value={true}>
      <Layout wide>
        <section className="grid items-center gap-10 py-6 md:grid-cols-[5fr_6fr] md:py-10">
          <div className="flex animate-rise flex-col gap-6">
            <h1 className="text-5xl leading-[1.05] sm:text-6xl">
              <Typewriter
                parts={[
                  'Understand English the way people ',
                  { text: 'really speak it', className: 'marker' },
                ]}
                speed={HEADING_SPEED}
              />
            </h1>
            <p className="max-w-md text-lg text-slate-600">
              <Typewriter
                parts={[
                  'Listen to short everyday scenes, write what you hear and get every word corrected. Try everything as a guest: no email, no password.',
                ]}
                speed={TEXT_SPEED}
                // Empieza cuando el título ya va acabando.
                delay={1700}
              />
            </p>
            <div className="flex flex-wrap gap-3">
              <GuestButton className="button button-primary px-5 py-3 text-base" />
              <a href="#demo" className="button px-5 py-3 text-base">
                <Typed text="Try a free scene" />
              </a>
            </div>
          </div>
          <div className="animate-rise [animation-delay:80ms]">
            <DictationPreview />
          </div>
        </section>

        <section className="border-t border-slate-200 pt-8" aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="sr-only">
            How it works
          </h2>
          <ol className="grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="font-display text-5xl leading-none font-semibold text-slate-300"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">
                    {/* Un paso detrás de otro: cada uno espera a que se escriba el anterior. */}
                    <Typewriter parts={[step.title]} speed={HEADING_SPEED} delay={index * 1600} />
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    <Typewriter
                      parts={[step.text]}
                      speed={TEXT_SPEED}
                      delay={index * 1600 + step.title.length * HEADING_SPEED}
                    />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Probar sin sesión y, al lado, qué se gana entrando como invitado. */}
        <section
          id="demo"
          className="grid scroll-mt-24 gap-8 rounded-2xl bg-surface p-5 ring-1 ring-slate-200 md:grid-cols-[3fr_2fr] md:p-8"
          aria-labelledby="try-it"
        >
          <div className="flex flex-col gap-4">
            <div>
              <h2 id="try-it" className="text-3xl">
                <Typewriter parts={['Try it now: a free scene']} speed={HEADING_SPEED} />
              </h2>
              <p className="mt-1 text-slate-600">
                <Typewriter
                  parts={['No account needed. Pick a scene, press Play and type what you hear.']}
                  speed={TEXT_SPEED}
                  delay={1000}
                />
              </p>
            </div>
            <DemoClips />
          </div>
          <AccountPitch />
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="series">
          <h2 id="series" className="text-center text-3xl">
            <Typewriter parts={['Scenes to practice with']} speed={HEADING_SPEED} />
          </h2>
          <SeriesGrid />
        </section>

        <section className="grid gap-6 md:grid-cols-[14rem_1fr]" aria-labelledby="features">
          <h2 id="features" className="text-3xl">
            <Typewriter parts={['Train your ear']} speed={HEADING_SPEED} />
          </h2>
          <dl className="grid gap-x-10 sm:grid-cols-2">
            {FEATURES.map(([title, text]) => (
              <div key={title} className="border-t border-slate-200 py-4">
                <dt className="font-semibold">
                  <Typed text={title} speed={HEADING_SPEED} />
                </dt>
                <dd className="mt-1 text-sm text-slate-600">
                  <Typed text={text} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <WordOfTheDayCard />

        <section className="flex flex-col items-center gap-4 border-t border-slate-200 py-12 text-center">
          <h2 className="max-w-lg text-4xl">
            <Typewriter
              parts={['Ready to train your ear ', { text: 'every day', className: 'marker' }, '?']}
              speed={HEADING_SPEED}
            />
          </h2>
          <p className="max-w-md text-slate-600">
            <Typewriter
              parts={[
                'Try it as a guest: your progress, your mistakes and your words are kept for 24 hours.',
              ]}
              speed={TEXT_SPEED}
              delay={1500}
            />
          </p>
          <GuestButton className="button button-primary px-5 py-3 text-base" />
        </section>
      </Layout>
    </TypingContext.Provider>
  );
}
