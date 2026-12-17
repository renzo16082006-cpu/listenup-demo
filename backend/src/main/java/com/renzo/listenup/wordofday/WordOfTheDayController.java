package com.renzo.listenup.wordofday;

import com.renzo.listenup.common.error.NotFoundException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Palabra poco común del día. Se elige con {@code día % número de palabras}: todos los usuarios ven
 * la misma, cambia cada día (a medianoche UTC) y rota sin fin.
 */
@RestController
public class WordOfTheDayController {

  /**
   * @param clipId un clip donde aparece la palabra, o {@code null} si no hay ninguno
   */
  public record WordOfTheDayResponse(
      String word, String meaningEs, String exampleEn, Long clipId) {}

  private final WordOfTheDayRepository words;

  public WordOfTheDayController(WordOfTheDayRepository words) {
    this.words = words;
  }

  @GetMapping("/api/word-of-the-day")
  @Transactional(readOnly = true)
  public WordOfTheDayResponse today() {
    long count = words.count();
    if (count == 0) {
      throw new NotFoundException("There are no words yet");
    }
    int index = (int) (LocalDate.now(ZoneOffset.UTC).toEpochDay() % count);
    WordOfTheDay word =
        words.findAll(PageRequest.of(index, 1, Sort.by("id"))).getContent().getFirst();
    return new WordOfTheDayResponse(
        word.getWord(),
        word.getMeaningEs(),
        word.getExampleEn(),
        words.findClipContaining(word.getWord()).orElse(null));
  }
}
