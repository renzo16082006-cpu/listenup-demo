package com.renzo.listenup.checker;

/**
 * Distancia de Levenshtein entre dos palabras: el número mínimo de letras que hay que insertar,
 * borrar o cambiar para convertir una en la otra. Ejemplo: "house" → "hause" = 1.
 */
final class LetterDistance {

  private LetterDistance() {}

  static int between(String first, String second) {
    // Solo hace falta recordar la fila anterior de la tabla, no la tabla entera.
    int[] previous = new int[second.length() + 1];
    for (int j = 0; j <= second.length(); j++) {
      previous[j] = j;
    }
    for (int i = 1; i <= first.length(); i++) {
      int[] current = new int[second.length() + 1];
      current[0] = i;
      for (int j = 1; j <= second.length(); j++) {
        int sameLetter = first.charAt(i - 1) == second.charAt(j - 1) ? 0 : 1;
        int change = previous[j - 1] + sameLetter;
        int insertOrDelete = Math.min(previous[j], current[j - 1]) + 1;
        current[j] = Math.min(change, insertOrDelete);
      }
      previous = current;
    }
    return previous[second.length()];
  }
}
