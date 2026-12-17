package com.renzo.listenup.checker;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Tabla de contracciones y formas informales con su forma completa: "don't" → "do not", "gonna" →
 * "going to". Para añadir una nueva solo hay que tocar esta clase.
 *
 * <p>Algunas contracciones tienen dos significados ("he's" = "he is" o "he has"). En ese caso se
 * guardan los dos y el corrector acepta cualquiera.
 *
 * <p>Solo se expanden palabras de la tabla. Por eso los posesivos ("John's") no se tocan.
 */
final class ContractionMap {

  private static final List<String> NEGATED_VERBS =
      List.of(
          "do", "does", "did", "is", "are", "was", "were", "have", "has", "had", "would", "should",
          "could", "must", "need", "might");

  private static final List<String> HAVE_SUBJECTS =
      List.of("i", "you", "we", "they", "could", "should", "would", "might", "must");

  private static final List<String> WILL_SUBJECTS =
      List.of("i", "you", "he", "she", "it", "we", "they", "that", "there", "who");

  private static final List<String> IS_OR_HAS_SUBJECTS =
      List.of("he", "she", "it", "that", "there", "here", "what", "who", "where", "how");

  private static final List<String> WOULD_OR_HAD_SUBJECTS =
      List.of("i", "you", "he", "she", "it", "we", "they", "who", "that", "there");

  private static final Map<String, List<String>> EXPANSIONS = buildTable();

  private ContractionMap() {}

  /** Formas completas de una palabra; si no es una contracción, la misma palabra. */
  static List<String> expansions(String word) {
    return EXPANSIONS.getOrDefault(word, List.of(word));
  }

  private static Map<String, List<String>> buildTable() {
    Map<String, List<String>> table = new HashMap<>();
    addIrregularForms(table);
    addInformalForms(table);
    addSuffix(table, "n't", List.of(" not"), NEGATED_VERBS);
    addSuffix(table, "'m", List.of(" am"), List.of("i"));
    addSuffix(table, "'re", List.of(" are"), List.of("you", "we", "they"));
    addSuffix(table, "'ve", List.of(" have"), HAVE_SUBJECTS);
    addSuffix(table, "'ll", List.of(" will"), WILL_SUBJECTS);
    addSuffix(table, "'s", List.of(" is", " has"), IS_OR_HAS_SUBJECTS);
    addSuffix(table, "'d", List.of(" would", " had"), WOULD_OR_HAD_SUBJECTS);
    return Map.copyOf(table);
  }

  /** Contracciones que no siguen la regla "palabra + sufijo". */
  private static void addIrregularForms(Map<String, List<String>> table) {
    table.put("can't", List.of("can not"));
    table.put("cannot", List.of("can not"));
    table.put("won't", List.of("will not"));
    table.put("shan't", List.of("shall not"));
    table.put("ain't", List.of("is not", "are not", "am not"));
    table.put("let's", List.of("let us"));
    table.put("y'all", List.of("you all"));
  }

  private static void addInformalForms(Map<String, List<String>> table) {
    table.put("gonna", List.of("going to"));
    table.put("wanna", List.of("want to"));
    table.put("gotta", List.of("got to"));
    table.put("lemme", List.of("let me"));
    table.put("gimme", List.of("give me"));
    table.put("kinda", List.of("kind of"));
    table.put("sorta", List.of("sort of"));
    table.put("outta", List.of("out of"));
    table.put("dunno", List.of("do not know"));
  }

  /** Añade "base + sufijo" → "base + cada significado". Ej.: "he" + "'s" → "he is", "he has". */
  private static void addSuffix(
      Map<String, List<String>> table, String suffix, List<String> meanings, List<String> bases) {
    for (String base : bases) {
      table.put(base + suffix, meanings.stream().map(meaning -> base + meaning).toList());
    }
  }
}
