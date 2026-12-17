package com.renzo.listenup.vocabulary;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.renzo.listenup.vocabulary.DailyWordsController.DailyWord;
import java.io.IOException;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class DailyWordsControllerTest {

  @Test
  void givesFiveDifferentWordsADayAndNoRepeatsUntilTheListEnds() throws IOException {
    DailyWordsController controller = new DailyWordsController(new ObjectMapper());
    LocalDate day = LocalDate.of(2026, 11, 17);

    Set<String> seen = new HashSet<>();
    for (int i = 0; i < 20; i++) {
      List<DailyWord> words = controller.forDay(day.plusDays(i));
      assertThat(words).hasSize(5).allSatisfy(word -> assertThat(word.meaningEs()).isNotBlank());
      words.forEach(word -> seen.add(word.word()));
    }

    assertThat(seen).hasSize(100);
    assertThat(controller.forDay(day)).isEqualTo(controller.forDay(day.plusDays(20)));
  }
}
