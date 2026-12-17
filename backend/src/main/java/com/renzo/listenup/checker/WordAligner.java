package com.renzo.listenup.checker;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Empareja las palabras de la frase correcta con las del usuario buscando la combinación con menos
 * errores (distancia de edición a nivel de palabra, la misma idea que Levenshtein pero con palabras
 * en vez de letras).
 *
 * <p>Sin esto, comparar posición a posición fallaría en cuanto falte una palabra: en "i like green
 * apples" contra "i like apples", todo lo que va después del hueco quedaría descolocado.
 *
 * <p>Funciona en dos pasos: primero se rellena una tabla con el coste mínimo de alinear cada
 * prefijo de una frase con cada prefijo de la otra; después se recorre la tabla hacia atrás para
 * recuperar qué decisiones dieron ese coste mínimo.
 */
final class WordAligner {

  private static final int SHORT_WORD_MAX_LENGTH = 5;

  /** Coste de dejar una palabra sin pareja (falta o sobra). */
  private static final int GAP_COST = 2;

  List<CheckedToken> align(List<String> expected, List<String> actual) {
    int[][] costs = costTable(expected, actual);
    return traceBack(costs, expected, actual);
  }

  /** {@code costs[i][j]} = coste mínimo de alinear las primeras i esperadas con las j escritas. */
  private int[][] costTable(List<String> expected, List<String> actual) {
    int[][] costs = new int[expected.size() + 1][actual.size() + 1];
    for (int i = 1; i <= expected.size(); i++) {
      costs[i][0] = i * GAP_COST;
    }
    for (int j = 1; j <= actual.size(); j++) {
      costs[0][j] = j * GAP_COST;
    }
    for (int i = 1; i <= expected.size(); i++) {
      for (int j = 1; j <= actual.size(); j++) {
        int pair = costs[i - 1][j - 1] + pairCost(expected.get(i - 1), actual.get(j - 1));
        int missing = costs[i - 1][j] + GAP_COST;
        int extra = costs[i][j - 1] + GAP_COST;
        costs[i][j] = Math.min(pair, Math.min(missing, extra));
      }
    }
    return costs;
  }

  /** Recorre la tabla desde el final hasta el principio y devuelve los tokens en orden. */
  private List<CheckedToken> traceBack(int[][] costs, List<String> expected, List<String> actual) {
    List<CheckedToken> tokens = new ArrayList<>();
    int i = expected.size();
    int j = actual.size();
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && cameFromPair(costs, expected, actual, i, j)) {
        String expectedWord = expected.get(--i);
        String actualWord = actual.get(--j);
        tokens.add(new CheckedToken(expectedWord, actualWord, compare(expectedWord, actualWord)));
      } else if (i > 0 && costs[i][j] == costs[i - 1][j] + GAP_COST) {
        tokens.add(new CheckedToken(expected.get(--i), null, TokenStatus.MISSING));
      } else {
        tokens.add(new CheckedToken(null, actual.get(--j), TokenStatus.EXTRA));
      }
    }
    Collections.reverse(tokens);
    return tokens;
  }

  private boolean cameFromPair(
      int[][] costs, List<String> expected, List<String> actual, int i, int j) {
    return costs[i][j] == costs[i - 1][j - 1] + pairCost(expected.get(i - 1), actual.get(j - 1));
  }

  /**
   * Emparejar una palabra casi correcta cuesta menos que una incorrecta, para que el alineador
   * prefiera juntar "house" con "hause" antes que con otra palabra cualquiera.
   */
  private int pairCost(String expectedWord, String actualWord) {
    return switch (compare(expectedWord, actualWord)) {
      case CORRECT -> 0;
      case MISSPELLED -> 1;
      default -> GAP_COST;
    };
  }

  private TokenStatus compare(String expectedWord, String actualWord) {
    if (expectedWord.equals(actualWord)) {
      return TokenStatus.CORRECT;
    }
    int allowedTypos = expectedWord.length() <= SHORT_WORD_MAX_LENGTH ? 1 : 2;
    boolean almostRight = LetterDistance.between(expectedWord, actualWord) <= allowedTypos;
    return almostRight ? TokenStatus.MISSPELLED : TokenStatus.WRONG;
  }
}
