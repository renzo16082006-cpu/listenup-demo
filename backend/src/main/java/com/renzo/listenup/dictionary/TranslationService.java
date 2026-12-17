package com.renzo.listenup.dictionary;

import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.SpanishResponse.Sense;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Traducción al español de una palabra, sacada de las tablas "Translations" de su página de
 * Wiktionary: un significado corto en inglés y cómo se dice en español. Las escriben personas: no
 * es traducción automática ni IA.
 *
 * <p>Las palabras conjugadas ("delivered", "annoying") no tienen tabla propia: su página dice de
 * qué palabra vienen ({@code {{infl of|en|deliver}}}) y se usa la de esa. Las muy largas ("get")
 * tienen la tabla en una subpágina ("get/translations").
 */
@Service
public class TranslationService {

  private static final int MAX_CACHED_WORDS = 2_000;
  private static final int MAX_SENSES = 6;
  private static final int MAX_TRANSLATIONS = 4;

  /** Una tabla: {@code {{trans-top|gloss}}} (o trans-top-see, checktrans-top) ... trans-bottom. */
  private static final Pattern TABLE =
      Pattern.compile(
          "\\{\\{(?:check)?trans-top(?:-see)?((?:\\|[^}]*)?)}}(.*?)\\{\\{trans-bottom}}",
          Pattern.DOTALL);

  private static final Pattern SPANISH_LINE =
      Pattern.compile("^\\*\\s*Spanish:(.*)$", Pattern.MULTILINE);

  /** {@code {{t|es|sofá|m}}} o {@code {{t+|es|sofá}}}: la palabra es el tercer campo. */
  private static final Pattern TRANSLATION = Pattern.compile("\\{\\{t\\+?\\|es\\|([^|}]+)");

  private static final Pattern BASE_WORD =
      Pattern.compile(
          "\\{\\{(?:infl of|inflection of|past participle of|present participle of|plural of"
              + "|simple past of|third-person singular of)\\|en\\|([^|}]+)");

  private static final Pattern LINK = Pattern.compile("\\[\\[(?:[^|\\]]*\\|)?([^]]*)]]");
  private static final Pattern TEMPLATE = Pattern.compile("\\{\\{[^}]*}}");

  private final WiktionaryPages pages;
  private final MachineTranslator machine;

  // shortcut: caché en memoria que se vacía entera al llenarse, como en DictionaryService.
  private final Map<String, Optional<SpanishResponse>> cache = new ConcurrentHashMap<>();

  public TranslationService(WiktionaryPages pages, MachineTranslator machine) {
    this.pages = pages;
    this.machine = machine;
  }

  /**
   * @throws NotFoundException si Wiktionary no tiene traducción al español
   * @throws DictionaryUnavailableException si Wiktionary no responde o falla
   */
  public SpanishResponse lookUp(String rawWord) {
    String word = rawWord.replace('’', '\'');
    if (cache.size() >= MAX_CACHED_WORDS) {
      cache.clear();
    }
    // Primero Wiktionary (traducciones escritas por personas); si no tiene nada, la automática.
    return cache
        .computeIfAbsent(word, this::fetchAnyCase)
        .or(() -> machine.toSpanish(word).map(spanish -> automatic(word, spanish)))
        .orElseThrow(() -> new NotFoundException("No Spanish translation for \"" + word + "\""));
  }

  private static SpanishResponse automatic(String word, String spanish) {
    return new SpanishResponse(word, List.of(new Sense("", List.of(spanish))), true);
  }

  /** Tal cual ("I" es el pronombre) y, si no hay nada, en minúsculas ("You're" → "you're"). */
  private Optional<SpanishResponse> fetchAnyCase(String word) {
    String lowerCase = word.toLowerCase(Locale.ROOT);
    Optional<SpanishResponse> found = fetch(word, true);
    return found.isPresent() || lowerCase.equals(word) ? found : fetch(lowerCase, true);
  }

  private Optional<SpanishResponse> fetch(String word, boolean followBaseWord) {
    Optional<String> english = pages.english(word);
    if (english.isEmpty()) {
      return Optional.empty();
    }
    List<Sense> senses = withoutWord(senses(english.get()), word);
    if (senses.isEmpty() && english.get().contains("translation subpage")) {
      senses =
          withoutWord(
              pages.raw(word + "/translations").map(TranslationService::senses).orElse(senses),
              word);
    }
    if (!senses.isEmpty()) {
      return Optional.of(new SpanishResponse(word, senses));
    }
    Matcher base = BASE_WORD.matcher(english.get());
    // Solo un salto: "delivered" → "deliver", nunca una cadena de páginas.
    return followBaseWord && base.find() ? fetch(base.group(1).trim(), false) : Optional.empty();
  }

  /** Las tablas con traducción al español, en el orden de la página (lo común primero). */
  static List<Sense> senses(String wikitext) {
    List<Sense> senses = new ArrayList<>();
    Matcher table = TABLE.matcher(wikitext);
    while (table.find() && senses.size() < MAX_SENSES) {
      Matcher line = SPANISH_LINE.matcher(table.group(2));
      if (!line.find()) {
        continue;
      }
      Set<String> spanish = new LinkedHashSet<>();
      Matcher translation = TRANSLATION.matcher(line.group(1));
      while (translation.find() && spanish.size() < MAX_TRANSLATIONS) {
        spanish.add(plainText(translation.group(1)));
      }
      spanish.remove("");
      if (!spanish.isEmpty()) {
        senses.add(new Sense(gloss(table.group(1)), List.copyOf(spanish)));
      }
    }
    return senses;
  }

  /**
   * Quita la propia palabra inglesa cuando Wiktionary la pone como préstamo ("couch" entre las
   * traducciones de "couch"): no ayuda a entenderla. Un significado que se queda sin traducciones
   * desaparece.
   */
  static List<Sense> withoutWord(List<Sense> senses, String word) {
    return senses.stream()
        .map(sense ->
            new Sense(
                sense.meaning(),
                sense.spanish().stream()
                    .filter(spanish -> !spanish.equalsIgnoreCase(word))
                    .toList()))
        .filter(sense -> !sense.spanish().isEmpty())
        .toList();
  }

  /** El primer campo de la plantilla que no sea {@code id=...}; puede no haber ninguno. */
  private static String gloss(String parameters) {
    for (String parameter : parameters.split("\\|")) {
      if (!parameter.isBlank() && !parameter.contains("=")) {
        return plainText(parameter);
      }
    }
    return "";
  }

  /** Sin enlaces ([[sofá]] → sofá), sin plantillas y sin espacios invisibles. */
  private static String plainText(String wikitext) {
    String withoutLinks = LINK.matcher(wikitext).replaceAll("$1");
    return TEMPLATE
        .matcher(withoutLinks)
        .replaceAll("")
        .replace("​", "")
        .replaceAll("\\s+", " ")
        .trim();
  }
}
