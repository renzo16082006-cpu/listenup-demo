package com.renzo.listenup.dictionary;

import java.util.List;

/**
 * Cómo se dice una palabra en español, según cada uno de sus significados.
 *
 * @param automatic {@code true} si no viene de Wiktionary sino de la traducción automática
 *     (MyMemory): el navegador lo dice, porque puede ser menos exacta
 */
public record SpanishResponse(String word, List<Sense> senses, boolean automatic) {

  /** De Wiktionary: escrita por personas. */
  public SpanishResponse(String word, List<Sense> senses) {
    this(word, senses, false);
  }

  /**
   * @param meaning el significado en inglés, muy corto ("furniture for seating")
   * @param spanish las traducciones al español de ese significado ("sofá", "sillón")
   */
  public record Sense(String meaning, List<String> spanish) {}
}
