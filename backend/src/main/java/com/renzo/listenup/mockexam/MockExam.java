package com.renzo.listenup.mockexam;

import java.util.List;
import java.util.Locale;

/**
 * Un examen oficial de práctica (Cambridge B1 Preliminary, B2 First, EOI, Aptis...) con el formato
 * del de verdad. Los textos y preguntas son propios, no copiados del examen. Cada examen tiene sus
 * pruebas ({@code papers}: reading, writing, listening) y cada prueba, sus partes.
 */
public record MockExam(
    String id,
    String title,
    String level,
    Double passMark,
    List<Paper> papers,
    List<LevelBand> levels) {

  /**
   * Nivel aproximado según la nota: desde {@code from} (0.6 = 60 %) se considera {@code label}. Es
   * orientativo; el examen real convierte la nota con sus propias tablas.
   */
  public record LevelBand(double from, String label) {}

  /** Parte de la nota que aprueba (0.6 = 60 %); sin indicar, el 70 % del B1 Preliminary. */
  public double passMarkOrDefault() {
    return passMark == null ? 0.7 : passMark;
  }

  /**
   * @param minutes duración oficial de la prueba
   */
  public record Paper(String id, String title, int minutes, List<Part> parts) {}

  /**
   * Una parte de la prueba, con su forma de preguntar.
   *
   * @param passage texto común a todas las preguntas (un artículo, un texto con huecos), o {@code
   *     null}
   * @param choices lista común de la que se eligen las respuestas {@code SHARED} (los 8 textos de
   *     la Part 2, las 8 frases de la Part 4), o {@code null}
   * @param variants otras versiones de esta parte (otro texto, otras preguntas, los mismos puntos):
   *     cada intento sale con una al azar, para que el examen casi nunca se repita; o {@code null}
   * @param pick si hay banco de preguntas sueltas: cuántas salen en cada intento, al azar; o {@code
   *     null} (salen todas)
   * @param fixedOptions {@code true} si las opciones no se barajan ("the man", "the woman", "both")
   */
  public record Part(
      String id,
      String title,
      String instructions,
      String passage,
      List<Choice> choices,
      List<Line> audio,
      List<Item> items,
      List<Part> variants,
      Integer pick,
      boolean fixedOptions) {

    /** Esta parte y sus otras versiones. */
    public List<Part> versions() {
      return variants == null
          ? List.of(this)
          : java.util.stream.Stream.concat(java.util.stream.Stream.of(this), variants.stream())
              .toList();
    }

    /** Lo que vale la parte: las preguntas que salen (todas, o {@code pick}) por sus puntos. */
    public int marks() {
      return pick == null
          ? items.stream().mapToInt(Item::marks).sum()
          : pick * items.getFirst().marks();
    }

    /** Cuántas preguntas salen en cada intento. */
    public int questions() {
      return pick == null ? items.size() : pick;
    }
  }

  /**
   * Una línea del audio de un Listening: quién habla ("A", "B" o "N" para un narrador) y qué dice.
   * El navegador lo lee con su voz, una voz distinta por persona.
   */
  public record Line(String speaker, String text) {}

  /** Una opción de la lista común: "A" y su texto. */
  public record Choice(String letter, String text) {}

  /** Cómo se contesta una pregunta. */
  public enum ItemType {
    /** Elegir una de sus propias opciones (A, B, C o D). */
    CHOICE,
    /** Elegir una letra de la lista común de la parte. */
    SHARED,
    /**
     * Escribir una palabra (open cloze). Con {@code keyword}, formarla a partir de esa palabra
     * (word formation: COMPETE → competition).
     */
    WORD,
    /**
     * Completar {@code sentence} con 2 a 5 palabras, una de ellas {@code keyword} sin cambiarla,
     * para que diga lo mismo que {@code prompt} (key word transformation).
     */
    TRANSFORMATION,
    /** Escribir un texto (email, artículo, historia): se revisa en el navegador, sin IA. */
    WRITING
  }

  /**
   * Una tarea de Writing. No tiene una respuesta buena: se comprueba lo que se puede comprobar sin
   * IA (palabras, saludo, cada nota, conectores) y luego se compara con el modelo.
   *
   * @param notes las notas que hay que contestar (el email de la Part 1), con palabras pista
   * @param startsWith frase con la que tiene que empezar (la historia de la Part 2), o {@code null}
   * @param letter {@code true} si es un email o una carta: debe llevar saludo y despedida
   * @param model un texto modelo, para comparar al terminar
   * @param minParagraphs párrafos que debe tener como mínimo; {@code null} = 2
   * @param linkers conectores del nivel (el ensayo del B2 espera however, whereas...); {@code null}
   *     = los del B1
   */
  public record Writing(
      int minWords,
      int maxWords,
      List<Note> notes,
      String startsWith,
      boolean letter,
      String model,
      Integer minParagraphs,
      List<String> linkers) {}

  /** Una nota del email ("Tell him about...") y palabras que suelen aparecer al contestarla. */
  public record Note(String text, List<String> keywords) {}

  /**
   * @param prompt la pregunta, el aviso que hay que entender o el número del hueco
   * @param options opciones propias ({@code CHOICE}); {@code null} en los demás tipos
   * @param answers respuestas válidas: el texto de la opción, la letra o las palabras aceptadas
   * @param explanation por qué es esa, en español
   * @param explanationEn lo mismo en inglés
   * @param keyword la palabra en mayúsculas de la que se forma la respuesta ({@code WORD}) o que
   *     hay que usar ({@code TRANSFORMATION}), o {@code null}
   * @param sentence la segunda frase con el hueco {@code ____} ({@code TRANSFORMATION}), o {@code
   *     null}
   * @param points lo que vale si está bien; {@code null} = 1 (en el B2 First, la Part 4 vale 2)
   */
  public record Item(
      String id,
      ItemType type,
      String prompt,
      List<String> options,
      List<String> answers,
      String explanation,
      String explanationEn,
      Writing writing,
      List<Line> audio,
      String keyword,
      String sentence,
      Integer points) {

    public int marks() {
      return points == null ? 1 : points;
    }

    /** Sin mayúsculas, espacios de sobra ni apóstrofo curvo: "Don’t " = "don't". */
    public boolean accepts(String answer) {
      String given = normalize(answer);
      return !given.isEmpty() && answers.stream().map(Item::normalize).anyMatch(given::equals);
    }

    private static String normalize(String text) {
      return text == null
          ? ""
          : text.trim().replace('’', '\'').replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
  }
}
