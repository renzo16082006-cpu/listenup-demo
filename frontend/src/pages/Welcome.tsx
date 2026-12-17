import { Link, useSearchParams } from 'react-router-dom';
import ExplanationToggle from '../components/ExplanationToggle';
import { Icon, type IconName } from '../components/Icon';
import Layout from '../components/Layout';
import { useExplanationLanguage } from '../hooks/useExplanationLanguage';
import { safeNext } from '../utils/safeNext';

type Text = { es: string; en: string };
type Stop = { icon: IconName; title: string; to?: string; text: Text };

/** El recorrido, en el orden de la cabecera: el día, practicar, lo tuyo y los ajustes. */
const GROUPS: { title: string; stops: Stop[] }[] = [
  {
    title: 'Every day',
    stops: [
      {
        icon: 'today',
        title: 'Today’s plan',
        to: '/',
        text: {
          es: 'En la portada tienes el plan de hoy: repasar fallos, una escena nueva, un tema de gramática y tus tarjetas. Cada paso hecho se marca en verde.',
          en: 'The home page shows today’s plan: review your mistakes, a new scene, a grammar topic and your cards. Each step turns green when it is done.',
        },
      },
    ],
  },
  {
    title: 'Practice',
    stops: [
      {
        icon: 'scenes',
        title: 'Scenes',
        to: '/clips',
        text: {
          es: 'Escenas cortas del día a día, leídas por la voz del navegador. Escuchas cada frase y la escribes. Si te atascas, pide ayuda palabra a palabra o mira la traducción.',
          en: 'Short everyday scenes read aloud by your browser. Listen to each line and type it. If you get stuck, ask for help word by word or see the translation.',
        },
      },
      {
        icon: 'grammar',
        title: 'Grammar',
        to: '/grammar',
        text: {
          es: 'Temas con reglas claras y ejercicios en tres niveles (Easy, Medium, Hard). Las estrellas muestran lo que ya dominas.',
          en: 'Topics with clear rules and exercises at three levels (Easy, Medium, Hard). Stars show what you have mastered.',
        },
      },
      {
        icon: 'sounds',
        title: 'Sounds',
        to: '/sounds',
        text: {
          es: 'Los sonidos del inglés que más cuestan, con palabras parecidas para aprender a oír la diferencia.',
          en: 'The English sounds that are hardest to hear, with similar words to learn to tell them apart.',
        },
      },
    ],
  },
  {
    title: 'Your learning',
    stops: [
      {
        icon: 'exams',
        title: 'Exams',
        to: '/exams',
        text: {
          es: 'Exámenes de práctica con el formato del B1 Preliminary, el B2 First, la EOI B2 y Aptis (no son oficiales): Reading, Listening, Writing y más, con nota y nivel estimado. Las preguntas que fallas vuelven otro día en el repaso de fallos.',
          en: 'Practice tests in the format of B1 Preliminary, B2 First, EOI B2 and Aptis (not official): Reading, Listening, Writing and more, with a score and an estimated level. The questions you miss come back another day in the mistakes review.',
        },
      },
      {
        icon: 'review',
        title: 'Review',
        to: '/review',
        text: {
          es: 'Las escenas en las que fallaste vuelven a los pocos días, para repasarlas antes de olvidarlas.',
          en: 'The scenes you got wrong come back a few days later, so you review them before you forget.',
        },
      },
      {
        icon: 'words',
        title: 'My words',
        to: '/vocabulary',
        text: {
          es: 'Las palabras que guardas desde las escenas o la portada, con su significado y su pronunciación.',
          en: 'The words you save from scenes or the home page, with their meaning and pronunciation.',
        },
      },
      {
        icon: 'cards',
        title: 'Cards',
        to: '/cards',
        text: {
          es: 'Tus palabras como tarjetas. Las que aciertas vuelven más tarde y las que fallas, antes. El número de la cabecera dice cuántas tocan hoy.',
          en: 'Your words as flashcards. The ones you get right come back later; the ones you miss, sooner. The number in the header says how many are due today.',
        },
      },
      {
        icon: 'progress',
        title: 'Progress',
        to: '/progress',
        text: {
          es: 'Tu racha, el XP, el calendario de los días que practicas y las notas de los exámenes.',
          en: 'Your streak, XP, a calendar of the days you practise and your exam scores.',
        },
      },
    ],
  },
  {
    title: 'Settings',
    stops: [
      {
        icon: 'language',
        title: 'EN / ES',
        text: {
          es: 'Las explicaciones salen en español. Con el botón EN / ES de la cabecera las pasas a inglés (la interfaz siempre está en inglés). Pruébalo aquí abajo.',
          en: 'Explanations are in Spanish by default. The EN / ES button in the header switches them to English (the interface is always in English). Try it below.',
        },
      },
      {
        icon: 'install',
        title: 'Install app',
        text: {
          es: 'Instala ListenUp en el móvil o el ordenador para abrirla como una app. El botón sale en la cabecera si tu navegador lo permite.',
          en: 'Install ListenUp on your phone or computer to open it like an app. The button shows up in the header if your browser supports it.',
        },
      },
      {
        icon: 'help',
        title: 'This guide',
        text: {
          es: 'Puedes volver a verla cuando quieras desde el icono de ayuda de la cabecera.',
          en: 'You can see it again any time from the help icon in the header.',
        },
      },
    ],
  },
];

/**
 * Página `/welcome`: justo después de registrarse (y desde el icono de ayuda de la cabecera), qué
 * hay en cada parte de la web. Los textos siguen el botón EN / ES.
 */
export default function Welcome() {
  const language = useExplanationLanguage();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));

  return (
    <Layout>
      <div className="text-center">
        <h1>Welcome to ListenUp</h1>
        <p className="text-slate-600">
          {language === 'es'
            ? 'Un paseo rápido por la web: qué hay en cada parte y para qué sirve.'
            : 'A quick tour: what each part of the site is and what it is for.'}
        </p>
      </div>

      {GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-3">
          <h2 className="text-center text-xl font-bold">{group.title}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {group.stops.map((stop) => (
              <li
                key={stop.title}
                className="flex gap-3 rounded-xl border border-slate-200 bg-surface p-4"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-800">
                  <Icon name={stop.icon} className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold">
                    {stop.to ? (
                      <Link to={stop.to} className="hover:underline">
                        {stop.title}
                      </Link>
                    ) : (
                      stop.title
                    )}
                  </h3>
                  <p className="text-sm text-slate-600">{stop.text[language]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Link to={next} className="button button-primary">
          Let’s start
          <Icon name="arrowRight" />
        </Link>
        <ExplanationToggle />
      </div>
    </Layout>
  );
}
