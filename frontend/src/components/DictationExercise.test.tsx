import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { forwardRef, useImperativeHandle } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { checkAnswer, checkLine, revealLine, revealWord } from '../api/clips';
import { fetchGrammarTopics } from '../api/grammar';
import type { GrammarTopicSummary } from '../types/grammar';
import { fetchPronunciation, fetchSpanish, lookUpWord, translateSentence } from '../api/dictionary';
import { setSession } from '../api/session';
import { addWord } from '../api/vocabulary';
import type { CheckResult, Clip } from '../types/clip';
import type { VocabularyEntry } from '../types/user';
import DictationExercise from './DictationExercise';

vi.mock('../api/clips');
vi.mock('../api/grammar');
vi.mock('../api/dictionary');
vi.mock('../api/vocabulary');

const playerPlay = vi.fn();

// El reproductor real necesita YouTube; aquí se sustituye por uno falso con un botón.
vi.mock('./YouTubeClipPlayer', () => ({
  default: forwardRef(function FakePlayer(props: { onReplay?: () => void }, ref) {
    useImperativeHandle(ref, () => ({ play: playerPlay }));
    return (
      <button type="button" onClick={props.onReplay}>
        fake replay
      </button>
    );
  }),
}));

const CLIP: Clip = {
  id: 7,
  collectionId: 1,
  collectionName: 'Everyday phrases',
  title: null,
  youtubeVideoId: 'aB3_dE-6789',
  startSeconds: 10,
  endSeconds: 15,
  level: 'B1',
  accent: 'US',
  sourceName: 'Test channel',
  sourceUrl: 'https://example.com/video',
  demo: true,
  hints: ['secret', 'tell', 'wonderful'],
  // "I agree, really." en dos partes: el vídeo se pausa tras "I agree,".
  lines: [
    { startSeconds: 10, endSeconds: 12, blanks: [{ mask: '_' }, { mask: '_____,' }] },
    { startSeconds: 12, endSeconds: 15, blanks: [{ mask: '______.' }] },
  ],
};

const LINE_PASSED: CheckResult = {
  tokens: [
    { text: 'i', expected: 'i', status: 'CORRECT' },
    { text: 'agree', expected: 'agree', status: 'CORRECT' },
  ],
  accuracy: 1,
  passed: true,
  transcript: 'I agree,',
};

const LINE_FAILED: CheckResult = {
  tokens: [{ text: 'i', status: 'CORRECT' }, { status: 'MISSING' }],
  accuracy: 0.5,
  passed: false,
};

const FAILED: CheckResult = {
  tokens: [{ text: 'i', status: 'CORRECT' }, { status: 'MISSING' }, { status: 'MISSING' }],
  accuracy: 0.33,
  passed: false,
};

const PASSED: CheckResult = {
  tokens: [
    { text: 'i', expected: 'i', status: 'CORRECT' },
    { text: 'agree', expected: 'agree', status: 'CORRECT' },
    { text: 'really', expected: 'really', status: 'CORRECT' },
  ],
  accuracy: 1,
  passed: true,
  transcript: 'I agree, really.',
  boxes: ['CORRECT', 'CORRECT', 'CORRECT'],
};

function renderExercise(nextPath: string | null = '/practice/8', clip: Clip = CLIP) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice/7']}>
        <Routes>
          <Route
            path="/practice/7"
            element={<DictationExercise clip={clip} nextPath={nextPath} />}
          />
          <Route path="/practice/8" element={<p>next scene page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function wordBoxes() {
  return screen.getAllByRole('textbox', { name: /^part \d+, word/i });
}

/** Escribe cada palabra en su hueco de la parte actual, por orden. */
function writePart(text: string) {
  text
    .split(' ')
    .forEach((word, index) => fireEvent.change(wordBoxes()[index], { target: { value: word } }));
}

function click(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', { name }));
}

/** Se salta la primera parte y termina la escena (que se corrige entera). */
function skipAllParts() {
  click(/skip/i);
  click(/finish scene/i);
}

describe('DictationExercise', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    setSession(null);
  });

  it('shows only the blanks of the current part', () => {
    renderExercise();

    expect(screen.getByText(/part 1 of 2/i)).toBeInTheDocument();
    expect(wordBoxes()).toHaveLength(2);
    expect(screen.queryByRole('textbox', { name: /^part 2/i })).not.toBeInTheDocument();
  });

  it('shows the free hints and reveals the word of the box the user chooses', async () => {
    vi.mocked(revealWord).mockResolvedValue({ word: 'agree' });
    renderExercise();
    expect(within(screen.getByLabelText('Hints')).getAllByRole('listitem')).toHaveLength(2);
    // La primera casilla tiene el foco al empezar: la ayuda es para ella.
    expect(screen.getByRole('button', { name: 'Help with word 1' })).toBeEnabled();

    fireEvent.focus(wordBoxes()[1]);
    click('Help with word 2');

    await vi.waitFor(() => expect((wordBoxes()[1] as HTMLInputElement).value).toBe('agree'));
    expect(revealWord).toHaveBeenCalledWith(7, 0, 1);
    expect(wordBoxes()[1]).toHaveAttribute('readonly');
    // La ayuda pasa a la casilla que aún está vacía, sin tener que elegirla.
    expect(screen.getByRole('button', { name: 'Help with word 1' })).toBeEnabled();
  });

  it('after a check, helps with a wrong box and never with one that is already right', async () => {
    vi.mocked(checkLine).mockResolvedValue({ ...LINE_FAILED, boxes: ['CORRECT', 'MISSING'] });
    renderExercise();
    writePart('I');
    click('Check');
    await screen.findByText(/not yet/i);

    // La casilla que falta se marca también para quien no ve los colores.
    expect(wordBoxes()[1]).toHaveAttribute('aria-invalid', 'true');
    expect(wordBoxes()[1]).toHaveAccessibleName(/missing word/i);
    expect(wordBoxes()[0]).not.toHaveAttribute('aria-invalid');

    // El cursor sigue en la primera casilla, que está bien.
    fireEvent.focus(wordBoxes()[0]);

    expect(screen.getByRole('button', { name: 'Help with word 2' })).toBeEnabled();
  });

  it('drops the hint word when the user types it too, instead of shifting every word', () => {
    // "I agree, really." con la pista "agree" ya puesta en su hueco.
    renderExercise('/practice/8', {
      ...CLIP,
      hints: ['agree'],
      lines: [
        {
          startSeconds: 10,
          endSeconds: 15,
          blanks: [{ mask: '_' }, { mask: '_____,', hint: 0 }, { mask: '______.' }],
        },
      ],
    });
    const [first, , last] = wordBoxes() as HTMLInputElement[];

    // Con la tecla Espacio: escribe la frase entera tal como la oye.
    fireEvent.change(first, { target: { value: 'I' } });
    fireEvent.keyDown(first, { key: ' ' });
    fireEvent.change(last, { target: { value: 'agree' } });
    fireEvent.keyDown(last, { key: ' ' });
    expect(last.value).toBe('');
    expect(last).toHaveFocus();
    fireEvent.change(last, { target: { value: 'really' } });
    expect(last.value).toBe('really');

    // En el móvil el espacio llega dentro del texto: igual.
    fireEvent.change(first, { target: { value: 'I ' } });
    fireEvent.change(last, { target: { value: 'agree ' } });
    expect(last.value).toBe('');
  });

  it('checks a part and offers the next part when it is right', async () => {
    vi.mocked(checkLine).mockResolvedValue(LINE_PASSED);
    renderExercise();
    writePart('I agree');

    fireEvent.keyDown(wordBoxes()[1], { key: 'Enter' });

    expect(await screen.findByText(/correct!/i)).toBeInTheDocument();
    expect(checkLine).toHaveBeenCalledWith(7, 0, ['I', 'agree']);
    fireEvent.keyDown(wordBoxes()[1], { key: 'Enter' });
    expect(playerPlay).toHaveBeenCalledOnce();
    expect(screen.getByText(/part 2 of 2/i)).toBeInTheDocument();
  });

  it('lets the user fix a wrong part or skip it', async () => {
    vi.mocked(checkLine).mockResolvedValue(LINE_FAILED);
    renderExercise();
    writePart('I');

    click('Check');

    expect(await screen.findByText(/not yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /next part/i })).not.toBeInTheDocument();
    expect(wordBoxes()[0]).not.toHaveAttribute('readonly');
    click(/skip/i);
    expect(screen.getByText(/part 2 of 2/i)).toBeInTheDocument();
  });

  it('grades the whole scene after the last part with hints and replays used', async () => {
    vi.mocked(checkAnswer).mockResolvedValue(FAILED);
    vi.mocked(revealWord).mockResolvedValue({ word: 'I' });
    renderExercise();
    fireEvent.focus(wordBoxes()[0]);
    click('Help with word 1');
    await vi.waitFor(() => expect((wordBoxes()[0] as HTMLInputElement).value).toBe('I'));
    click('fake replay');
    click('fake replay');

    skipAllParts();

    expect(await screen.findByText(/scene finished/i)).toBeInTheDocument();
    expect(checkAnswer).toHaveBeenCalledWith(7, {
      answer: 'I',
      hintsUsed: 1,
      replays: 2,
      words: ['I', '', ''],
    });
    expect(screen.getByRole('link', { name: /next scene/i })).toHaveAttribute(
      'href',
      '/practice/8',
    );
  });

  it('shows the transcript and the next scene once the scene passes', async () => {
    vi.mocked(checkAnswer).mockResolvedValue(PASSED);
    renderExercise();

    skipAllParts();

    expect(await screen.findByText(/well done/i)).toBeInTheDocument();
    const summary = screen.getByRole('list', { name: 'Scene summary' });
    expect(within(summary).getByText('Part 2')).toBeInTheDocument();
    expect(within(summary).getByText('really.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Check' })).not.toBeInTheDocument();
  });

  it('points to the grammar topic behind a wrong word', async () => {
    vi.mocked(fetchGrammarTopics).mockResolvedValue([
      { slug: 'to-be', title: 'Am, is, are' } as GrammarTopicSummary,
    ]);
    vi.mocked(checkAnswer).mockResolvedValue({
      ...FAILED,
      tokens: [{ text: 'is', expected: 'are', status: 'WRONG' }],
    });
    renderExercise();

    skipAllParts();

    expect(await screen.findByRole('link', { name: /am, is, are/i })).toHaveAttribute(
      'href',
      '/grammar/to-be',
    );
  });

  it('shows what was said in every part, with the wrong words next to the right ones', async () => {
    vi.mocked(checkAnswer).mockResolvedValue({
      ...FAILED,
      transcript: 'I agree, really.',
      boxes: ['CORRECT', 'WRONG', 'MISSING'],
    });
    renderExercise();
    writePart('I agrea');

    skipAllParts();

    const summary = await screen.findByRole('list', { name: 'Scene summary' });
    expect(within(summary).getByText('agree,')).toBeInTheDocument();
    expect(within(summary).getByText('agrea').tagName).toBe('S');
    // La parte saltada también se ve.
    expect(within(summary).getByText('really.')).toBeInTheDocument();
    // Sin sesión se le invita a entrar como invitado.
    expect(screen.getByRole('link', { name: 'Try it as a guest' })).toHaveAttribute(
      'href',
      expect.stringContaining('/login?next='),
    );
  });

  it('goes back to the previous word with Backspace on an empty box', () => {
    renderExercise();

    fireEvent.keyDown(wordBoxes()[1], { key: 'Backspace' });

    expect(wordBoxes()[0]).toHaveFocus();
  });

  it('spreads a pasted sentence over the blanks', () => {
    renderExercise();

    fireEvent.change(wordBoxes()[0], { target: { value: 'I agree really' } });

    expect(wordBoxes().map((box) => (box as HTMLInputElement).value)).toEqual(['I', 'agree']);
    expect(wordBoxes()[1]).toHaveFocus();
  });

  it('shows the free hints of each part only in that part', () => {
    const perPart: Clip = {
      ...CLIP,
      hints: ['agree', 'really'],
      lines: [
        { startSeconds: 10, endSeconds: 12, blanks: [{ mask: '_' }, { mask: '_____,', hint: 0 }] },
        { startSeconds: 12, endSeconds: 15, blanks: [{ mask: '______.', hint: 1 }] },
      ],
    };
    renderExercise('/practice/8', perPart);
    const shownHints = () =>
      within(screen.getByLabelText('Hints'))
        .getAllByRole('listitem')
        .map((item) => item.textContent);

    expect(shownHints()).toEqual(['agree']);
    click(/skip/i);
    expect(shownHints()).toEqual(['really']);
  });

  it('skips the boxes that already show their hint', () => {
    // "I agree, really." con la pista "agree" ya puesta en su hueco.
    const withHint: Clip = {
      ...CLIP,
      hints: ['agree'],
      lines: [
        {
          startSeconds: 10,
          endSeconds: 15,
          blanks: [{ mask: '_' }, { mask: '_____,', hint: 0 }, { mask: '______.' }],
        },
      ],
    };
    renderExercise('/practice/8', withHint);
    const [first, hint, last] = wordBoxes() as HTMLInputElement[];
    expect(hint.value).toBe('agree');
    expect(hint).toHaveAttribute('readonly');

    fireEvent.keyDown(first, { key: ' ' });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: 'Backspace' });
    expect(first).toHaveFocus();

    // Al pegar la frase, cada palabra va a su hueco libre y la pista se queda como está.
    fireEvent.change(first, { target: { value: 'I really' } });
    expect(wordBoxes().map((box) => (box as HTMLInputElement).value)).toEqual([
      'I',
      'agree',
      'really',
    ]);

    // Si la frase pegada trae también la palabra de la pista, esa se salta y nada se corre.
    fireEvent.change(first, { target: { value: 'I Agree, really' } });
    expect(wordBoxes().map((box) => (box as HTMLInputElement).value)).toEqual([
      'I',
      'agree',
      'really',
    ]);
  });

  it('moves to the next word with Space', () => {
    renderExercise();

    fireEvent.keyDown(wordBoxes()[0], { key: ' ' });

    expect(wordBoxes()[1]).toHaveFocus();
  });

  it('shows the answer of the current part only and lets the user go on', async () => {
    vi.mocked(revealLine).mockResolvedValue({ transcript: 'I agree,' });
    renderExercise();

    click(/show answer/i);

    // La respuesta se escribe en los propios huecos, que ya no se pueden editar.
    expect(await screen.findByText('The answer is in the boxes.')).toBeInTheDocument();
    expect(wordBoxes().map((box) => (box as HTMLInputElement).value)).toEqual(['I', 'agree']);
    expect(wordBoxes()[1]).toHaveAttribute('readonly');
    expect(revealLine).toHaveBeenCalledWith(7, 0);
    click(/next part/i);
    expect(screen.getByText(/part 2 of 2/i)).toBeInTheDocument();
  });

  it('leaves counting the revealed parts to the server', async () => {
    vi.mocked(revealLine).mockResolvedValue({ transcript: 'I agree,' });
    vi.mocked(checkAnswer).mockResolvedValue(FAILED);
    renderExercise();
    click(/show answer/i);
    await screen.findByText('The answer is in the boxes.');

    click(/next part/i);
    click(/finish scene/i);

    await screen.findByText(/scene finished/i);
    expect(checkAnswer).toHaveBeenCalledWith(7, {
      answer: '',
      hintsUsed: 0,
      replays: 0,
      words: ['', '', ''],
    });
  });

  it('keeps the words typed before "Show answer" and says which parts were seen', async () => {
    vi.mocked(revealLine).mockResolvedValue({ transcript: 'I agree,' });
    vi.mocked(checkAnswer).mockResolvedValue({
      ...FAILED,
      transcript: 'I agree, really.',
      boxes: ['CORRECT', 'MISSING', 'MISSING'],
    });
    renderExercise();
    writePart('I');
    click(/show answer/i);
    await screen.findByText('The answer is in the boxes.');

    click(/next part/i);
    click(/finish scene/i);

    const summary = await screen.findByRole('list', { name: 'Scene summary' });
    expect(checkAnswer).toHaveBeenCalledWith(7, expect.objectContaining({ words: ['I', '', ''] }));
    expect(within(summary).getByText(/you saw the answer/i)).toBeInTheDocument();
  });

  it('explains why a right scene is not passed when most words came from Help', async () => {
    vi.mocked(checkAnswer).mockResolvedValue({ ...PASSED, passed: false });
    renderExercise();

    skipAllParts();

    expect(await screen.findByText(/too many words came from help/i)).toBeInTheDocument();
  });

  it('can go back to a part that was skipped', () => {
    renderExercise();
    click(/skip/i);

    click(/previous/i);

    expect(screen.getByText(/part 1 of 2/i)).toBeInTheDocument();
    expect(playerPlay).toHaveBeenCalledTimes(2);
  });

  it('offers to go back to the scenes after the last clip of the list', async () => {
    vi.mocked(checkAnswer).mockResolvedValue(FAILED);
    renderExercise(null);

    skipAllParts();

    expect(await screen.findByRole('link', { name: /back to scenes/i })).toBeInTheDocument();
  });

  it('explains that an account is needed when the clip is not a demo', async () => {
    vi.mocked(checkLine).mockRejectedValue(new ApiError(401, 'Sign in to practice this clip'));
    renderExercise();
    writePart('I');

    click('Check');

    expect(await screen.findByRole('alert')).toHaveTextContent(/you need a session/i);
  });

  it('replays the part with Ctrl+Space', () => {
    renderExercise();

    fireEvent.keyDown(window, { code: 'Space', ctrlKey: true });

    expect(playerPlay).toHaveBeenCalledOnce();
  });

  it('goes to the next scene with Ctrl+ArrowRight', () => {
    renderExercise();

    fireEvent.keyDown(window, { key: 'ArrowRight', ctrlKey: true });

    expect(screen.getByText('next scene page')).toBeInTheDocument();
  });

  it('shows the XP earned and lets a signed-in user save a word', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(checkAnswer).mockResolvedValue({ ...PASSED, xp: 18 });
    vi.mocked(addWord).mockResolvedValue({} as VocabularyEntry);
    vi.mocked(fetchSpanish).mockResolvedValue({
      word: 'agree',
      senses: [{ meaning: 'to have the same opinion', spanish: ['estar de acuerdo', 'coincidir'] }],
    });
    renderExercise();
    skipAllParts();

    // La etiqueta fija y el "+18 XP" que sube (solo adorno).
    expect(await screen.findAllByText('+18 XP')).toHaveLength(2);
    click('agree');
    // La traducción no se escribe: sale de Wiktionary.
    expect(screen.queryByLabelText(/translation/i)).not.toBeInTheDocument();
    click('Save “agree” to My words');

    expect(await screen.findByText(/saved to my words: agree/i)).toBeInTheDocument();
    expect(addWord).toHaveBeenCalledWith({
      word: 'agree',
      translation: 'estar de acuerdo, coincidir',
      exampleSentence: 'I agree, really.',
      clipId: 7,
    });
  });

  it('asks for the translation only when there is no Spanish for the word', async () => {
    setSession({
      accessToken: 'token',
      user: { id: 'u1', email: 'ana@example.com', displayName: 'Ana', role: 'USER' },
    });
    vi.mocked(checkAnswer).mockResolvedValue(PASSED);
    vi.mocked(addWord).mockResolvedValue({} as VocabularyEntry);
    vi.mocked(fetchSpanish).mockRejectedValue(new ApiError(404, 'No Spanish translation'));
    renderExercise();
    skipAllParts();
    await screen.findByText(/well done/i);

    click('really');
    click('Save “really” to My words');
    fireEvent.change(await screen.findByLabelText(/couldn’t find “really” in Spanish/i), {
      target: { value: 'de verdad' },
    });
    click('Save “really” to My words');

    expect(await screen.findByText(/saved to my words: really/i)).toBeInTheDocument();
    expect(addWord).toHaveBeenCalledWith(expect.objectContaining({ translation: 'de verdad' }));
  });

  it('fills in interjections like "Oh" and does not let the user edit them', () => {
    const withOh: Clip = {
      ...CLIP,
      lines: [
        {
          startSeconds: 10,
          endSeconds: 15,
          blanks: [{ mask: '__,', given: 'Oh' }, { mask: '_' }, { mask: '_____.' }],
        },
      ],
    };
    renderExercise('/practice/8', withOh);

    const [oh, first] = wordBoxes() as HTMLInputElement[];
    expect(oh.value).toBe('Oh');
    expect(oh).toHaveAttribute('readonly');
    expect(first).not.toHaveAttribute('readonly');
  });

  it('paints the result of a check on each box until the user changes it', async () => {
    vi.mocked(checkLine).mockResolvedValue({ ...LINE_FAILED, boxes: ['CORRECT', 'MISSING'] });
    renderExercise();
    writePart('I');
    click('Check');

    await screen.findByText(/not yet/i);
    const [first, second] = wordBoxes();
    expect(first.className).toContain('text-emerald-700');
    expect(second.className).toContain('text-red-700');

    fireEvent.change(second, { target: { value: 'agree' } });
    expect(second.className).not.toContain('text-red-700');
    expect(screen.queryByText(/not yet/i)).not.toBeInTheDocument();
  });

  it('opens the meaning of a word when its box is clicked in a solved part', async () => {
    vi.mocked(checkLine).mockResolvedValue(LINE_PASSED);
    vi.mocked(lookUpWord).mockResolvedValue({
      word: 'agree',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [{ definition: 'To share an opinion.', example: null }],
        },
      ],
      sourceUrl: 'https://en.wiktionary.org/wiki/agree',
    });
    renderExercise();
    writePart('I agree');
    click('Check');
    await screen.findByText(/correct!/i);

    fireEvent.focus(wordBoxes()[1]);

    expect(await screen.findByText('To share an opinion.')).toBeInTheDocument();
    expect(lookUpWord).toHaveBeenCalledWith('agree');
  });

  it('lets guests look up the meaning of a word but not save it', async () => {
    vi.mocked(checkAnswer).mockResolvedValue(PASSED);
    vi.mocked(lookUpWord).mockResolvedValue({
      word: 'agree',
      meanings: [
        {
          partOfSpeech: 'verb',
          definitions: [{ definition: 'To have the same opinion.', example: 'I agree with you.' }],
        },
      ],
      sourceUrl: 'https://en.wiktionary.org/wiki/agree',
    });
    vi.mocked(fetchSpanish).mockResolvedValue({
      word: 'agree',
      senses: [{ meaning: 'to have the same opinion', spanish: ['estar de acuerdo'] }],
    });
    vi.mocked(fetchPronunciation).mockResolvedValue({
      word: 'agree',
      sounds: [{ accent: 'US', ipa: '/əˈɡɹi/', audioUrl: 'https://media.test/agree-us.mp3' }],
    });
    renderExercise();
    skipAllParts();

    await screen.findByText(/well done/i);
    click('agree');
    click(/look up meaning/i);

    expect(await screen.findByText('To have the same opinion.')).toBeInTheDocument();
    expect(screen.getByText('“I agree with you.”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Wiktionary' })).toBeInTheDocument();
    expect(await screen.findByText('estar de acuerdo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /see it in spanish/i })).toHaveAttribute(
      'href',
      'https://www.wordreference.com/es/translation.asp?tranword=agree',
    );
    expect(lookUpWord).toHaveBeenCalledWith('agree');
    expect(await screen.findByText('/əˈɡɹi/')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Listen to agree (US)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /to my words/i })).not.toBeInTheDocument();
  });

  it('offers the words of a part once it is passed, not before', async () => {
    vi.mocked(checkLine).mockResolvedValue(LINE_PASSED);
    renderExercise();
    expect(screen.queryByRole('list', { name: 'Words of the sentence' })).not.toBeInTheDocument();

    writePart('I agree');
    click(/^check$/i);

    const words = await screen.findByRole('list', { name: 'Words of the sentence' });
    expect(
      within(words)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['I', 'agree']);
  });

  it('translates the whole sentence of a passed part when asked', async () => {
    vi.mocked(checkLine).mockResolvedValue(LINE_PASSED);
    vi.mocked(translateSentence).mockResolvedValue({
      text: 'I agree,',
      spanish: 'Estoy de acuerdo,',
    });
    renderExercise();
    writePart('I agree');
    click(/^check$/i);

    fireEvent.click(await screen.findByRole('button', { name: 'Translate the sentence' }));

    expect(await screen.findByText('Estoy de acuerdo,')).toBeInTheDocument();
    expect(translateSentence).toHaveBeenCalledWith('I agree,');
  });
});
