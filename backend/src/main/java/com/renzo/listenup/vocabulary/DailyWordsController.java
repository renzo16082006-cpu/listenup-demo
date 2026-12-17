package com.renzo.listenup.vocabulary;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.stream.IntStream;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Las 5 palabras útiles del día, de {@code vocabulary/daily-words.json}. Como la palabra del día:
 * todos ven las mismas, cambian a medianoche UTC y rotan sin repetirse hasta acabar la lista.
 */
@RestController
public class DailyWordsController {

  static final int PER_DAY = 5;

  public record DailyWord(String word, String meaningEs, String exampleEn) {}

  private final List<DailyWord> words;

  public DailyWordsController(ObjectMapper objectMapper) throws IOException {
    try (InputStream input =
        new ClassPathResource("vocabulary/daily-words.json").getInputStream()) {
      this.words = List.of(objectMapper.readValue(input, DailyWord[].class));
    }
    if (words.size() < PER_DAY) {
      throw new IllegalStateException("daily-words.json needs at least " + PER_DAY + " words");
    }
  }

  @GetMapping("/api/daily-words")
  public List<DailyWord> today() {
    return forDay(LocalDate.now(ZoneOffset.UTC));
  }

  /** Cada día empieza donde acabó el anterior: con 100 palabras, tardan 20 días en repetirse. */
  List<DailyWord> forDay(LocalDate day) {
    int start = (int) (day.toEpochDay() * PER_DAY % words.size());
    return IntStream.range(0, PER_DAY)
        .mapToObj(i -> words.get((start + i) % words.size()))
        .toList();
  }
}
