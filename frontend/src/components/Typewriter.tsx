import { createContext, useContext, useEffect, useRef, useState } from 'react';

/** Un trozo del texto: tal cual o con su clase (p. ej. el subrayado amarillo `marker`). */
export type TypewriterPart = string | { text: string; className: string };

type Props = {
  parts: TypewriterPart[];
  /** Milisegundos por letra: los títulos más despacio que los párrafos. */
  speed?: number;
  /** Espera antes de empezar, una vez visible. */
  delay?: number;
};

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;

/** Se anima solo la primera visita: a quien vuelve no se le hace esperar. */
const SEEN_KEY = 'listenup:typewriter-seen';

function alreadySeen(): boolean {
  try {
    return localStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Sin almacenamiento, se anima cada vez: no pasa nada.
  }
}

/**
 * Escribe un texto letra a letra cuando aparece en pantalla (también al bajar por la página).
 * Lo que falta por escribir ya ocupa su sitio, invisible: la página no da saltos. Los lectores de
 * pantalla leen el texto entero desde el principio. Sin animación si se pide reducir movimiento, si
 * el navegador no sabe cuándo se ve algo o si ya se vio en otra visita. Un clic, un toque o una
 * tecla lo terminan al momento: a quien quiere leer ya, no se le hace esperar.
 */
export default function Typewriter({ parts, speed = 28, delay = 0 }: Props) {
  const texts = parts.map((part) => (typeof part === 'string' ? part : part.text));
  const total = texts.join('').length;
  // Dónde empieza cada trozo dentro del texto entero.
  const starts = texts.map((_, index) => texts.slice(0, index).join('').length);
  // Se decide una vez, al montar: todo de golpe o letra a letra.
  const [instant] = useState(
    () => prefersReducedMotion() || typeof IntersectionObserver === 'undefined' || alreadySeen(),
  );
  const [shown, setShown] = useState(instant ? total : 0);
  const [started, setStarted] = useState(false);
  const element = useRef<HTMLSpanElement>(null);
  const done = shown >= total;

  // Empieza la primera vez que se ve (y no vuelve a empezar).
  useEffect(() => {
    if (instant) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        timer = window.setTimeout(() => setStarted(true), delay);
      },
      { threshold: 0.6 },
    );
    observer.observe(element.current!);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [instant, delay]);

  // Un clic, un toque o una tecla en cualquier sitio: todo escrito de golpe.
  useEffect(() => {
    if (instant || done) return;
    const finish = () => {
      setStarted(true);
      setShown(total);
    };
    document.addEventListener('pointerdown', finish);
    document.addEventListener('keydown', finish);
    return () => {
      document.removeEventListener('pointerdown', finish);
      document.removeEventListener('keydown', finish);
    };
  }, [instant, done, total]);

  // Una letra cada `speed` ms hasta acabar. La próxima visita ya no se anima.
  useEffect(() => {
    if (started) markSeen();
    if (!started || done) return;
    const timer = window.setInterval(() => setShown((count) => Math.min(count + 1, total)), speed);
    return () => window.clearInterval(timer);
  }, [started, done, speed, total]);

  // Sin animación, el texto tal cual (una sola vez, sin la copia para lectores de pantalla).
  if (instant) {
    return parts.map((part, index) =>
      typeof part === 'string' ? (
        part
      ) : (
        <span key={index} className={part.className}>
          {part.text}
        </span>
      ),
    );
  }

  return (
    <span ref={element}>
      <span className="sr-only">{texts.join('')}</span>
      <span aria-hidden="true">
        {parts.map((part, index) => {
          const text = texts[index];
          const className = typeof part === 'string' ? '' : part.className;
          const offset = starts[index];
          const visible = text.slice(0, Math.max(0, shown - offset));
          const rest = text.slice(visible.length);
          // El cursor solo mientras se escribe: los que esperan su turno no parpadean.
          const typingHere = started && !done && shown >= offset && shown < offset + text.length;
          return (
            <span key={index}>
              <span className={className}>{visible}</span>
              {typingHere && (
                <span className="-mr-0.5 inline-block h-[0.9em] w-0.5 animate-pulse bg-current align-[-0.1em]" />
              )}
              <span className={`${className} invisible`}>{rest}</span>
            </span>
          );
        })}
      </span>
    </span>
  );
}

/**
 * Dentro de la portada pública todo se escribe letra a letra; los bloques que también salen en
 * otras páginas (las demos, las series...) usan {@link Typed} y allí se ven tal cual.
 */
export const TypingContext = createContext(false);

/** Párrafos y textos cortos: más rápido que los títulos. */
export const TEXT_SPEED = 9;

/** Un texto que se escribe letra a letra si está dentro de la portada pública. */
export function Typed({ text, speed = TEXT_SPEED }: { text: string; speed?: number }) {
  return useContext(TypingContext) ? <Typewriter parts={[text]} speed={speed} /> : text;
}
