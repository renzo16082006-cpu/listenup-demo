/** Significados de una palabra, agrupados por tipo de palabra (datos de Wiktionary). */
export type DictionaryEntry = {
  word: string;
  meanings: {
    partOfSpeech: string;
    definitions: { definition: string; example: string | null }[];
  }[];
  sourceUrl: string;
};

/** Pronunciación: una entrada por acento con grabación real (primero US). */
export type Pronunciation = {
  word: string;
  sounds: { accent: 'US' | 'UK' | 'AU' | null; ipa: string | null; audioUrl: string | null }[];
};

/** Cómo se dice en español, por significados (tablas de traducción de Wiktionary). */
export type SpanishEntry = {
  /** La palabra de la que salen las traducciones ("deliver" si se buscó "delivered"). */
  word: string;
  senses: { meaning: string; spanish: string[] }[];
  /** Traducción automática (MyMemory), porque Wiktionary no tenía la palabra: puede fallar. */
  automatic?: boolean;
};
