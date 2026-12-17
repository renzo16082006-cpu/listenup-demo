package com.renzo.listenup.dictionary;

import java.util.List;

/**
 * Significados de una palabra, agrupados por tipo de palabra (nombre, verbo...). Cada significado
 * lleva un ejemplo cuando el diccionario lo tiene, para ver en qué casos se usa cada uno.
 *
 * @param sourceUrl página de Wiktionary de donde salen los datos (licencia CC BY-SA)
 */
public record DictionaryResponse(String word, List<Meaning> meanings, String sourceUrl) {

  public record Meaning(String partOfSpeech, List<Definition> definitions) {}

  /**
   * @param example frase de ejemplo, o {@code null}
   */
  public record Definition(String definition, String example) {}
}
