package com.renzo.listenup.checker;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Convierte un texto en una lista de palabras comparables: minúsculas, sin puntuación, con las
 * contracciones expandidas y los números pequeños escritos con letras.
 *
 * <p>Devuelve una lista de <b>variantes</b> porque algunas contracciones tienen dos significados:
 * "He's here" da {@code [he, is, here]} y {@code [he, has, here]}. Un texto sin ambigüedades da una
 * sola variante.
 */
final class TextNormalizer {

  /** Límite de variantes, para que una frase con muchas contracciones ambiguas no se dispare. */
  static final int MAX_VARIANTS = 32;

  /** Apóstrofos tipográficos y acentos sueltos que los teclados escriben en lugar de {@code '}. */
  private static final Pattern APOSTROPHE_LOOKALIKES =
      Pattern.compile("[\\u2019\\u2018\\u02BC`\\u00B4]");

  /** Todo lo que no sea letra, número o apóstrofo: puntuación, guiones, espacios... */
  private static final Pattern WORD_SEPARATORS = Pattern.compile("[^\\p{L}\\p{N}']+");

  /** Apóstrofos al principio o al final de una palabra (comillas simples, "goin'"). */
  private static final Pattern EDGE_APOSTROPHES = Pattern.compile("^'+|'+$");

  List<List<String>> variants(String text) {
    List<List<String>> variants = List.of(List.of());
    for (String word : words(text)) {
      variants = appendWord(variants, ContractionMap.expansions(word));
    }
    return variants;
  }

  private List<String> words(String text) {
    if (text == null) {
      return List.of();
    }
    String plainApostrophes = APOSTROPHE_LOOKALIKES.matcher(text).replaceAll("'");
    String lowercase = plainApostrophes.toLowerCase(Locale.ROOT);
    return Arrays.stream(WORD_SEPARATORS.split(lowercase))
        .map(word -> EDGE_APOSTROPHES.matcher(word).replaceAll(""))
        .filter(word -> !word.isEmpty())
        .map(NumberWords::toWord)
        .toList();
  }

  /**
   * Añade una palabra a todas las variantes. Si la palabra tiene dos significados, cada variante se
   * duplica (una por significado), salvo que se supere el límite: entonces se usa solo el primero.
   */
  private List<List<String>> appendWord(List<List<String>> variants, List<String> meanings) {
    boolean overLimit = variants.size() * meanings.size() > MAX_VARIANTS;
    List<String> usedMeanings = overLimit ? meanings.subList(0, 1) : meanings;

    List<List<String>> extended = new ArrayList<>();
    for (List<String> variant : variants) {
      for (String meaning : usedMeanings) {
        List<String> words = new ArrayList<>(variant);
        words.addAll(List.of(meaning.split(" ")));
        extended.add(List.copyOf(words));
      }
    }
    return extended;
  }
}
