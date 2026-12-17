package com.renzo.listenup.dictionary;

import com.renzo.listenup.clip.ClipRepository;
import com.renzo.listenup.common.error.NotFoundException;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Significado y pronunciación de una palabra. Público: los invitados también pueden usarlo en los
 * clips de demo y en la página de sonidos.
 */
@RestController
public class DictionaryController {

  /** Solo una palabra suelta, con apóstrofo o guion por dentro ("don't", "well-known"). */
  private static final String WORD = "[A-Za-z]+(['’-][A-Za-z]+)*";

  private final DictionaryService dictionary;
  private final PronunciationService pronunciation;
  private final TranslationService translations;
  private final MachineTranslator machine;
  private final ClipRepository clips;

  /** Una frase y su traducción automática al español. */
  public record SentenceTranslation(String text, String spanish) {}

  public DictionaryController(
      DictionaryService dictionary,
      PronunciationService pronunciation,
      TranslationService translations,
      MachineTranslator machine,
      ClipRepository clips) {
    this.dictionary = dictionary;
    this.pronunciation = pronunciation;
    this.translations = translations;
    this.machine = machine;
    this.clips = clips;
  }

  /** Traducción automática de una frase entera (una parte del dictado ya resuelta). */
  @GetMapping("/api/dictionary/translate")
  public SentenceTranslation translate(@RequestParam @NotBlank @Size(max = 300) String text) {
    // Solo frases de las escenas: así nadie puede usar la API para gastar la cuota del traductor
    // con textos suyos. Son pocas y se guardan en caché, así que casi nunca se llama fuera.
    if (!clips.isSceneText(text.trim())) {
      throw new NotFoundException("No translation for this sentence");
    }
    return machine
        .toSpanish(text)
        .map(spanish -> new SentenceTranslation(text, spanish))
        .orElseThrow(() -> new NotFoundException("No translation for this sentence"));
  }

  @GetMapping("/api/dictionary/{word}")
  public DictionaryResponse lookUp(
      @PathVariable @Size(max = 40) @Pattern(regexp = WORD) String word) {
    return dictionary.lookUp(word);
  }

  @GetMapping("/api/dictionary/{word}/pronunciation")
  public PronunciationResponse pronunciation(
      @PathVariable @Size(max = 40) @Pattern(regexp = WORD) String word) {
    return pronunciation.lookUp(word);
  }

  @GetMapping("/api/dictionary/{word}/spanish")
  public SpanishResponse spanish(
      @PathVariable @Size(max = 40) @Pattern(regexp = WORD) String word) {
    return translations.lookUp(word);
  }
}
