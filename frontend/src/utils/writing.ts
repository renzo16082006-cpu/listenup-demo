/** Una tarea de Writing tal como llega del servidor (con el modelo, para enseñarlo al terminar). */
export type WritingTask = {
  minWords: number;
  maxWords: number;
  /** Las notas que hay que contestar, con palabras que suelen aparecer al hacerlo. */
  notes: { text: string; keywords: string[] }[];
  /** Frase con la que tiene que empezar (historias), o null. */
  startsWith: string | null;
  /** Email o carta: lleva saludo y despedida. */
  letter: boolean;
  model: string;
  /** Párrafos que debe tener como mínimo (sin indicar, 2). */
  minParagraphs?: number | null;
  /** Conectores del nivel (sin indicar, los del B1; [] = no se miran). */
  linkers?: string[] | null;
};

export type WritingCheck = { label: string; ok: boolean; detail: string };

/** Conectores que el examen B1 espera ver (además de "and"). */
const B1_LINKERS = [
  'but',
  'because',
  'so',
  'also',
  'then',
  'however',
  'although',
  'when',
  'if',
  'as well',
  'first',
  'finally',
  'after that',
  'while',
  'since',
];

const plain = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'");

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** ¿Aparece la palabra o expresión, entera? ("so" no cuenta dentro de "also"). */
function contains(text: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z'])${escaped}($|[^a-z'])`).test(text);
}

/**
 * Lo que se puede comprobar sin IA: longitud, saludo y despedida, la frase inicial, cada nota,
 * conectores y párrafos. No da nota: ayuda a ver qué falta antes de compararlo con el modelo.
 */
export function checkWriting(text: string, task: WritingTask): WritingCheck[] {
  const lower = plain(text);
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const words = countWords(text);
  const checks: WritingCheck[] = [
    {
      label: 'Length',
      ok: words >= task.minWords && words <= task.maxWords,
      detail: `${words} words (aim for about ${Math.round((task.minWords + task.maxWords) / 2 / 10) * 10}).`,
    },
  ];
  if (task.startsWith) {
    checks.push({
      label: 'Starts with the given sentence',
      ok: lower.trim().startsWith(plain(task.startsWith).replace(/[.!?]$/, '')),
      detail: `It must begin: “${task.startsWith}”`,
    });
  }
  if (task.letter) {
    checks.push({
      label: 'Greeting',
      ok: /^(hi|hello|hey|dear)\b/i.test(lines[0] ?? ''),
      detail: 'Start with Hi / Hello / Dear + name.',
    });
    checks.push({
      label: 'Closing',
      ok: lines
        .slice(-3)
        .some((line) =>
          /^(love|best wishes|best|regards|kind regards|see you|bye|take care|thanks|cheers|yours|write soon|speak soon)\b/i.test(
            line,
          ),
        ),
      detail: 'End with Love / Best wishes / See you soon + your name.',
    });
  }
  for (const note of task.notes) {
    checks.push({
      label: note.text,
      ok: note.keywords.some((keyword) => contains(lower, plain(keyword))),
      detail: 'Answer every point: the examiner checks them all.',
    });
  }
  // Sin conectores ([]) en las respuestas de pocas palabras (Aptis Part 1).
  const expected = task.linkers ?? B1_LINKERS;
  const linkers = expected.filter((linker) => contains(lower, plain(linker)));
  if (expected.length > 0) {
    checks.push({
      label: 'Linking words',
      ok: linkers.length >= 3,
      detail: linkers.length
        ? `You used: ${linkers.join(', ')}. Try to use at least 3 different ones.`
        : `Use words like ${expected.slice(0, 6).join(', ')}.`,
    });
  }
  const paragraphs = text.split(/\n\s*\n/).filter((block) => block.trim()).length;
  checks.push({
    label: 'Paragraphs',
    ok: paragraphs >= (task.minParagraphs ?? 2),
    detail: `${paragraphs} ${paragraphs === 1 ? 'paragraph' : 'paragraphs'}. Leave an empty line between ideas.`,
  });
  return checks;
}
