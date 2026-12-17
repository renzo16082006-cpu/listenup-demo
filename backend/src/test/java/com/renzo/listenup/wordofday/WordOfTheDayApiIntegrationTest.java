package com.renzo.listenup.wordofday;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.renzo.listenup.IntegrationTest;
import com.renzo.listenup.clip.ClipRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

class WordOfTheDayApiIntegrationTest extends IntegrationTest {

  @Autowired private ClipRepository clips;
  @Autowired private JdbcTemplate jdbc;

  @Test
  void theWordOfTheDayIsPublic() {
    JsonNode word = rest.getForObject("/api/word-of-the-day", JsonNode.class);

    assertThat(word.get("word").asText()).isNotBlank();
    assertThat(word.get("meaningEs").asText()).isNotBlank();
    assertThat(word.get("exampleEn").asText()).isNotBlank();
  }

  @Test
  void thereAreThirtySeedWords() {
    assertThat(jdbc.queryForObject("SELECT count(*) FROM word_of_the_day", Integer.class))
        .isEqualTo(30);
  }

  @Test
  void pointsToAClipThatContainsTheWholeWord() {
    clips.deleteAll();
    String word = rest.getForObject("/api/word-of-the-day", JsonNode.class).get("word").asText();
    // Contiene la palabra solo como parte de otra: no cuenta.
    createClip("Un" + word + "ly speaking, no.");
    long clip = createClip("That was " + word.toUpperCase() + ", really.");

    JsonNode result = rest.getForObject("/api/word-of-the-day", JsonNode.class);

    assertThat(result.get("clipId").asLong()).isEqualTo(clip);
  }
}
