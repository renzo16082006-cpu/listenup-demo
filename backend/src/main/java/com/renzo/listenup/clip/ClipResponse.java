package com.renzo.listenup.clip;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Clip tal y como lo ve cualquier usuario. <b>No tiene campo de transcripción a propósito</b>: así
 * es imposible enviarla por descuido y que alguien haga trampa mirando la red.
 *
 * <p>{@code lines} son las frases de la escena: cuándo empieza y acaba cada una (el vídeo se pausa
 * al final; {@code exactEnd} dice si ese fin lo ajustó el ADMIN a mano o es el inicio de la línea
 * siguiente, al que el reproductor añade un margen) y la "forma" de sus palabras para pintar huecos
 * ({@code ___ ____?}). Cada letra o número se cambia por "_" y se deja la puntuación: se sabe
 * cuántas palabras hay y cuánto miden, nunca cuáles son.
 *
 * <p>Excepción: en una escena de voz ({@code youtubeVideoId} null) cada línea lleva su texto en
 * {@code spoken}, porque la voz del navegador necesita el texto para leerlo. Quien mire la red
 * puede verlo; en la demo se acepta a cambio de no depender de vídeos de terceros.
 */
public record ClipResponse(
    Long id,
    Long collectionId,
    String collectionName,
    String title,
    String youtubeVideoId,
    BigDecimal startSeconds,
    BigDecimal endSeconds,
    Level level,
    Accent accent,
    String sourceName,
    String sourceUrl,
    boolean demo,
    List<String> hints,
    List<Line> lines) {

  /** Una frase de la escena, sin su texto. */
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public record Line(
      BigDecimal startSeconds,
      BigDecimal endSeconds,
      boolean exactEnd,
      List<Blank> blanks,
      String spoken) {}

  /**
   * Un hueco por palabra.
   *
   * @param mask la palabra con sus letras cambiadas por "_" ("Don't," → "___'_,")
   * @param hint posición en {@code hints} si esta palabra es una pista (para ponerla en su sitio
   *     cuando se desbloquee); ausente si no lo es
   * @param given la palabra ya escrita si es una expresión sin más ("Oh", "uh-huh", "hmm"): no
   *     enseña nada tener que adivinar cuántas haches lleva; ausente en las palabras de verdad
   */
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public record Blank(String mask, Integer hint, String given) {}

  /**
   * Sonidos y exclamaciones que no son palabras de vocabulario. Admite letras repetidas ("Ohhh",
   * "Hmmm"); "hum", "who" o "hey" no entran porque son palabras de verdad.
   */
  private static final Pattern INTERJECTION =
      Pattern.compile(
          "o+h+|u+h+|u+h*m+|h+u+h+|h+m+|m+|m+h+m+|a+h+|a+w+|e+w+|e+h+|e+r+m*|w+h+o+a+|(ha)+h?"
              + "|o+o+h*|o+w+|u+g+h+|u+h+-h+u+h+|u+h+-o+h+|m+-h+m+|w+o+w+|y+a+y+|p+h+e+w+|s+h+"
              + "|p+s+t+|o+o+p+s+",
          Pattern.CASE_INSENSITIVE);

  static ClipResponse from(Clip clip) {
    return new ClipResponse(
        clip.getId(),
        clip.getCollection().getId(),
        clip.getCollection().getName(),
        clip.getTitle(),
        clip.getYoutubeVideoId(),
        clip.getStartSeconds(),
        clip.getEndSeconds(),
        clip.getLevel(),
        clip.getAccent(),
        clip.getSourceName(),
        clip.getSourceUrl(),
        clip.isDemo(),
        List.copyOf(clip.getHints()),
        lines(clip));
  }

  /** Un clip sin líneas guardadas es una sola línea que dura todo el clip. */
  private static List<Line> lines(Clip clip) {
    List<ClipLine> stored = clip.getLines();
    List<String> texts =
        stored.isEmpty()
            ? List.of(clip.getTranscript())
            : stored.stream().map(ClipLine::getText).toList();
    List<List<Blank>> blanks = blanks(texts, clip.getHints());

    List<Line> lines = new ArrayList<>();
    for (int i = 0; i < texts.size(); i++) {
      BigDecimal start =
          stored.isEmpty() ? clip.getStartSeconds() : stored.get(i).getStartSeconds();
      BigDecimal ownEnd = stored.isEmpty() ? null : stored.get(i).getEndSeconds();
      BigDecimal nextStart =
          i + 1 < stored.size() ? stored.get(i + 1).getStartSeconds() : clip.getEndSeconds();
      String spoken = clip.isVoiceScene() ? texts.get(i) : null;
      lines.add(
          new Line(
              start, ownEnd != null ? ownEnd : nextStart, ownEnd != null, blanks.get(i), spoken));
    }
    return lines;
  }

  /** Huecos de cada línea. Cada pista se coloca en la primera palabra que coincide con ella. */
  static List<List<Blank>> blanks(List<String> texts, List<String> hints) {
    List<Integer> unplaced = new ArrayList<>();
    for (int i = 0; i < hints.size(); i++) {
      unplaced.add(i);
    }
    List<List<Blank>> lines = new ArrayList<>();
    for (String text : texts) {
      List<Blank> blanks = new ArrayList<>();
      for (String word : wordsOf(text)) {
        String bare = bareWord(word);
        Integer hint =
            unplaced.stream()
                .filter(index -> bareWord(hints.get(index)).equals(bare))
                .findFirst()
                .orElse(null);
        unplaced.remove(hint); // remove(Object): quita esa pista, no la posición.
        // Sin quitar apóstrofos: "'er" (her) es una palabra, no una expresión.
        String letters = word.replaceAll("^[^\\p{L}']+|[^\\p{L}']+$", "");
        String given = INTERJECTION.matcher(letters).matches() ? letters : null;
        blanks.add(new Blank(word.replaceAll("[\\p{L}\\p{N}]", "_"), hint, given));
      }
      lines.add(blanks);
    }
    return lines;
  }

  /** Las palabras de una línea tal como se ven en los huecos: una casilla por cada una. */
  public static List<String> wordsOf(String text) {
    return List.of(text.trim().split("\\s+"));
  }

  private static String bareWord(String word) {
    return word.replaceAll("[^\\p{L}\\p{N}']", "").toLowerCase(Locale.ROOT);
  }
}
