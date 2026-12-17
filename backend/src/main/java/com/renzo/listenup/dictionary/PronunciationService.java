package com.renzo.listenup.dictionary;

import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.dictionary.PronunciationResponse.Sound;
import java.nio.charset.StandardCharsets;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.util.DigestUtils;
import org.springframework.web.util.UriUtils;

/**
 * Pronunciación de una palabra: transcripción fonética y grabaciones de personas, sacadas del texto
 * de su página de Wiktionary ({@code {{IPA|en|...}}} y {@code {{audio|en|archivo|a=US}}}). No es
 * una voz sintética. Las grabaciones se sirven desde Wikimedia Commons en mp3, que suena en todos
 * los navegadores (los originales .ogg no funcionan en Safari).
 */
@Service
public class PronunciationService {

  private static final int MAX_CACHED_WORDS = 2_000;
  private static final String COMMONS_MP3 =
      "https://upload.wikimedia.org/wikipedia/commons/transcoded/";

  /** Orden de preferencia: las series son de EE. UU. */
  private static final List<String> ACCENTS = List.of("US", "UK", "AU");

  /** Cómo escribe Wiktionary cada acento en {@code a=}. */
  private static final Map<String, String> ACCENT_LABELS =
      Map.ofEntries(
          Map.entry("us", "US"),
          Map.entry("ga", "US"),
          Map.entry("general american", "US"),
          Map.entry("uk", "UK"),
          Map.entry("rp", "UK"),
          Map.entry("england", "UK"),
          Map.entry("southern england", "UK"),
          Map.entry("british", "UK"),
          Map.entry("au", "AU"),
          Map.entry("australia", "AU"),
          Map.entry("gen au", "AU"));

  private static final Pattern IPA = Pattern.compile("\\{\\{IPA\\|en\\|([^}|]+)");
  private static final Pattern AUDIO = Pattern.compile("\\{\\{audio\\|en\\|([^}|]+)([^}]*)}}");
  private static final Pattern ACCENT_PARAM = Pattern.compile("\\|a=([^|}]+)");

  private final WiktionaryPages pages;

  // shortcut: caché en memoria que se vacía entera al llenarse, como en DictionaryService.
  private final Map<String, Optional<PronunciationResponse>> cache = new ConcurrentHashMap<>();

  public PronunciationService(WiktionaryPages pages) {
    this.pages = pages;
  }

  /**
   * @throws NotFoundException si no hay ni transcripción ni grabación
   * @throws DictionaryUnavailableException si Wiktionary no responde o falla
   */
  public PronunciationResponse lookUp(String rawWord) {
    String word = rawWord.replace('’', '\'');
    if (cache.size() >= MAX_CACHED_WORDS) {
      cache.clear();
    }
    return cache
        .computeIfAbsent(word, this::fetchAnyCase)
        .orElseThrow(() -> new NotFoundException("No pronunciation found for \"" + word + "\""));
  }

  /** Tal cual ("I" es el pronombre) y, si no hay nada, en minúsculas ("You're" → "you're"). */
  private Optional<PronunciationResponse> fetchAnyCase(String word) {
    String lowerCase = word.toLowerCase(Locale.ROOT);
    Optional<PronunciationResponse> found = fetch(word);
    return found.isPresent() || lowerCase.equals(word) ? found : fetch(lowerCase);
  }

  private Optional<PronunciationResponse> fetch(String word) {
    return pages.english(word).flatMap(english -> toResponse(word, english));
  }

  /**
   * Una grabación por acento (la primera de cada uno) y la primera transcripción de la sección en
   * inglés de la página.
   */
  static Optional<PronunciationResponse> toResponse(String word, String english) {
    Matcher ipaMatch = IPA.matcher(english);
    String ipa = ipaMatch.find() ? ipaMatch.group(1).trim() : null;

    Map<String, Sound> byAccent = new LinkedHashMap<>();
    Matcher audio = AUDIO.matcher(english);
    while (audio.find()) {
      Matcher accentParam = ACCENT_PARAM.matcher(audio.group(2));
      String accent =
          accentParam.find()
              ? ACCENT_LABELS.get(accentParam.group(1).trim().toLowerCase(Locale.ROOT))
              : null;
      byAccent.putIfAbsent(accent, new Sound(accent, ipa, mp3Url(audio.group(1).trim())));
    }
    List<Sound> sounds =
        byAccent.values().stream()
            .sorted(Comparator.comparingInt(PronunciationService::accentOrder))
            .toList();
    if (sounds.isEmpty() && ipa != null) {
      sounds = List.of(new Sound(null, ipa, null));
    }
    return sounds.isEmpty()
        ? Optional.empty()
        : Optional.of(new PronunciationResponse(word, sounds));
  }

  /**
   * Dirección del mp3 que Wikimedia genera de cada audio. La carpeta sale del MD5 del nombre del
   * archivo (con la primera letra en mayúscula y guiones bajos en vez de espacios).
   */
  static String mp3Url(String fileName) {
    String name =
        Character.toUpperCase(fileName.charAt(0)) + fileName.substring(1).replace(' ', '_');
    String md5 = DigestUtils.md5DigestAsHex(name.getBytes(StandardCharsets.UTF_8));
    String encoded = UriUtils.encodePathSegment(name, StandardCharsets.UTF_8);
    return COMMONS_MP3
        + md5.charAt(0)
        + "/"
        + md5.substring(0, 2)
        + "/"
        + encoded
        + "/"
        + encoded
        + ".mp3";
  }

  /** US, UK, AU y, al final, los demás acentos o los que no se saben. */
  private static int accentOrder(Sound sound) {
    // List.of(...).indexOf(null) lanza NullPointerException: el null se trata aparte.
    int index = sound.accent() == null ? -1 : ACCENTS.indexOf(sound.accent());
    return index < 0 ? ACCENTS.size() : index;
  }
}
