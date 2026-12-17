package com.renzo.listenup.grammar;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Un tema de gramática ("must, have to, should") con su explicación y sus ejercicios. Se carga de
 * {@code grammar/topics.json} (ver {@link GrammarCatalog}): es contenido fijo, no se edita desde la
 * app.
 *
 * @param group bloque de la página ("Basic", "Intermediate", "Advanced"); los temas van en orden de
 *     más fácil a más difícil
 * @param intro reglas del tema en español, una por elemento
 * @param introEn las mismas reglas en inglés, para quien elige todo en inglés ({@code null} si aún
 *     no están: se usan las de español)
 */
public record GrammarTopic(
    String slug,
    String group,
    String title,
    String summary,
    List<String> intro,
    List<String> introEn,
    List<Exercise> exercises) {

  /** Sin reglas en inglés. */
  public GrammarTopic(
      String slug,
      String group,
      String title,
      String summary,
      List<String> intro,
      List<Exercise> exercises) {
    this(slug, group, title, summary, intro, null, exercises);
  }

  /** Las reglas en inglés, o las de español si aún no están traducidas. */
  public List<String> introInEnglish() {
    return introEn == null ? intro : introEn;
  }

  public enum ExerciseType {
    /** Elegir una de las opciones. */
    CHOICE,
    /**
     * Escribir lo que falta. Con varios huecos, cada respuesta separa las de cada hueco con {@code
     * /} ("had known / would have gone").
     */
    TYPE,
    /** Ordenar las palabras ({@code options}) para formar la frase. */
    ORDER,
    /** Encontrar la palabra que está mal en la frase (la respuesta es esa palabra). */
    ERROR,
    /** Escribir la frase entera de otra forma (la pista va en la propia frase). */
    REWRITE,
    /**
     * Unir cada principio ({@code options}, en orden) con su final. La respuesta son los finales en
     * ese orden, separados por {@code |}.
     */
    MATCH,
    /** Elegir, de las frases de {@code options}, la que está bien. */
    PICK
  }

  /** Nivel de un ejercicio. Cada ronda de un tema es de un solo nivel. */
  public enum Difficulty {
    EASY,
    MEDIUM,
    HARD
  }

  /**
   * @param level de qué nivel es: cada tema tiene un banco de ejercicios por nivel
   * @param sentence frase con hueco {@code ___} ({@code CHOICE}, {@code TYPE}), la frase con un
   *     error ({@code ERROR}), la frase que reescribir ({@code REWRITE}) o la instrucción
   * @param options opciones para elegir ({@code CHOICE}, {@code PICK}), palabras para ordenar
   *     ({@code ORDER}) o principios de frase ({@code MATCH})
   * @param answers respuestas válidas ("mustn't" y "must not" valen igual)
   * @param explanation por qué es esa y no otra, en español
   * @param explanationEn lo mismo en inglés ({@code null} si aún no está: se usa la de español)
   */
  public record Exercise(
      ExerciseType type,
      Difficulty level,
      String sentence,
      List<String> options,
      List<String> answers,
      String explanation,
      String explanationEn) {

    /** Sin explicación en inglés. */
    public Exercise(
        ExerciseType type,
        Difficulty level,
        String sentence,
        List<String> options,
        List<String> answers,
        String explanation) {
      this(type, level, sentence, options, answers, explanation, null);
    }

    /** La explicación en inglés, o la de español si aún no está traducida. */
    public String explanationInEnglish() {
      return explanationEn == null ? explanation : explanationEn;
    }

    private static final Pattern SPACES = Pattern.compile("\\s+");
    private static final Pattern EDGE_PUNCTUATION = Pattern.compile("^[.,!?;:\"]+|[.,!?;:\"]+$");
    private static final Pattern PART_SEPARATOR = Pattern.compile("[/|]");

    /** Lo más largo que se acepta como respuesta (las de unir mitades juntan todos los finales). */
    public static final int MAX_ANSWER_LENGTH = 300;

    /** Compara parte a parte (huecos o finales): la puntuación de cada una no cuenta. */
    public boolean accepts(String answer) {
      List<String> given = normalizedParts(answer);
      return answers.stream().map(Exercise::normalizedParts).anyMatch(given::equals);
    }

    /** Las partes de una respuesta separadas por {@code /} o {@code |}, sin espacios de sobra. */
    static List<String> parts(String text) {
      return Arrays.stream(PART_SEPARATOR.split(text == null ? "" : text, -1))
          .map(String::trim)
          .toList();
    }

    private static List<String> normalizedParts(String text) {
      return parts(text).stream().map(Exercise::normalize).toList();
    }

    /**
     * Sin mayúsculas, espacios de sobra, apóstrofo curvo ni puntuación en los bordes: "Mustn’t " =
     * "mustn't" y "You should have called." = "you should have called".
     */
    static String normalize(String text) {
      String straight = text == null ? "" : text.replace('’', '\'').toLowerCase(Locale.ROOT);
      String spaced = SPACES.matcher(straight).replaceAll(" ").trim();
      return EDGE_PUNCTUATION.matcher(spaced).replaceAll("").trim();
    }

    /** Las palabras de un texto ya normalizadas y ordenadas, para comparar sin mirar el orden. */
    static List<String> sortedWords(String text) {
      return Arrays.stream(normalize(text).split(" "))
          .map(word -> EDGE_PUNCTUATION.matcher(word).replaceAll(""))
          .sorted()
          .toList();
    }
  }
}
