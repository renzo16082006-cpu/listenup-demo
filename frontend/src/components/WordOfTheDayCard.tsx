import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { fetchWordOfTheDay } from '../api/vocabulary';
import { splitAroundWord } from '../utils/vocabulary';
import { useContext } from 'react';
import Typewriter, { TEXT_SPEED, Typed, TypingContext } from './Typewriter';
import { Icon } from './Icon';

/** Palabra poco común del día. Si falla la carga, la tarjeta simplemente no aparece. */
export default function WordOfTheDayCard() {
  const word = useQuery({ queryKey: ['word-of-the-day'], queryFn: fetchWordOfTheDay });
  const typing = useContext(TypingContext);

  if (!word.data) {
    return null;
  }
  const { word: text, meaningEs, exampleEn, clipId } = word.data;

  return (
    <section
      aria-labelledby="word-of-the-day"
      className="grid gap-x-8 gap-y-2 border-y border-slate-200 py-6 sm:grid-cols-[14rem_1fr]"
    >
      <h2
        id="word-of-the-day"
        className="font-sans text-xs font-semibold tracking-widest text-slate-500 uppercase sm:pt-2"
      >
        <Typed text="Word of the day" />
      </h2>
      <div className="flex flex-col gap-1">
        <p className="font-display text-4xl font-semibold">
          <Typed text={text} speed={60} />
        </p>
        <p lang="es" className="text-slate-700">
          <Typed text={meaningEs} />
        </p>
        <p className="text-slate-600 italic">
          {typing ? (
            <Typewriter
              parts={[
                '“',
                ...splitAroundWord(exampleEn, text).map((part, index) =>
                  index % 2 === 1 ? { text: part, className: 'marker' } : part,
                ),
                '”',
              ]}
              speed={TEXT_SPEED}
            />
          ) : (
            <>
              “
              {splitAroundWord(exampleEn, text).map((part, index) =>
                index % 2 === 1 ? (
                  <mark key={index} className="marker">
                    {part}
                  </mark>
                ) : (
                  part
                ),
              )}
              ”
            </>
          )}
        </p>
        {clipId !== null && (
          <Link to={`/practice/${clipId}`} className="self-start text-sm text-blue-800">
            <Typed text="Hear it in a scene" /> <Icon name="arrowRight" />
          </Link>
        )}
      </div>
    </section>
  );
}
