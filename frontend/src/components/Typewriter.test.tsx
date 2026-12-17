import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Typewriter from './Typewriter';

/** Un IntersectionObserver de mentira: el texto "aparece en pantalla" al llamar a `appear`. */
function fakeObserver() {
  let callback: IntersectionObserverCallback = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
  return () =>
    act(() => callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as never));
}

/** Lo que se ve escrito (sin el texto para lectores de pantalla ni lo invisible). */
function typed(container: HTMLElement) {
  const visual = container.querySelector('[aria-hidden="true"]')!;
  return [...visual.querySelectorAll(':scope > span > span:first-child')]
    .map((span) => span.textContent)
    .join('');
}

describe('Typewriter', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('types letter by letter once it is on screen, keeping the full text for screen readers', () => {
    vi.useFakeTimers();
    const appear = fakeObserver();
    const { container } = render(
      <Typewriter parts={['Hi ', { text: 'there', className: 'marker' }]} speed={10} />,
    );

    expect(container.querySelector('.sr-only')).toHaveTextContent('Hi there');
    expect(typed(container)).toBe('');

    appear();
    // Primero arranca (tras la espera, 0 ms aquí) y luego va una letra cada 10 ms.
    act(() => vi.advanceTimersByTime(0));
    act(() => vi.advanceTimersByTime(45));
    expect(typed(container)).toBe('Hi t');
    expect(container.querySelector('.marker')).toHaveTextContent('t');

    act(() => vi.advanceTimersByTime(100));
    expect(typed(container)).toBe('Hi there');
  });

  it('finishes at once with a click or a key, and is not animated on the next visit', () => {
    vi.useFakeTimers();
    const appear = fakeObserver();
    const { container, unmount } = render(<Typewriter parts={['Hello there']} speed={10} />);
    appear();
    act(() => vi.advanceTimersByTime(30));
    expect(typed(container)).not.toBe('Hello there');

    fireEvent.pointerDown(document.body);
    expect(typed(container)).toBe('Hello there');
    unmount();

    // Otra visita: el texto, tal cual, sin animar.
    const again = render(<Typewriter parts={['Hello there']} speed={10} />);
    expect(again.container).toHaveTextContent(/^Hello there$/);
    expect(again.container.querySelector('.sr-only')).toBeNull();
  });

  it('shows everything at once without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { container } = render(
      <Typewriter parts={['Hello ', { text: 'you', className: 'marker' }]} />,
    );

    // El texto una sola vez, sin la copia para lectores de pantalla.
    expect(container).toHaveTextContent(/^Hello you$/);
    expect(container.querySelector('.sr-only')).toBeNull();
    expect(container.querySelector('.marker')).toHaveTextContent('you');
  });
});
