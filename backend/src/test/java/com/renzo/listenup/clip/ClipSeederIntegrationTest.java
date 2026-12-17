package com.renzo.listenup.clip;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.renzo.listenup.IntegrationTest;
import java.io.IOException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;

class ClipSeederIntegrationTest extends IntegrationTest {

  @Autowired private ClipSeeder seeder;
  @Autowired private ClipRepository clips;
  @Autowired private ClipService clipService;
  @Autowired private JdbcTemplate jdbc;

  @BeforeEach
  void deleteAllClipsAndImportedBatches() {
    clips.deleteAll();
    jdbc.update("DELETE FROM seed_batches");
  }

  @Test
  void importsEveryClipOfAValidFile() throws IOException {
    seeder.importFrom(new ClassPathResource("seed/test-clips.json"));

    assertThat(clips.count()).isEqualTo(2);
    assertThat(clipService.demo())
        .singleElement()
        .satisfies(clip -> {
          assertThat(clip.youtubeVideoId()).isEqualTo("TESTVIDEO01");
          assertThat(clip.collectionName()).isEqualTo("Everyday phrases");
          assertThat(clip.hints()).containsExactly("test", "sentence");
        });
  }

  @Test
  void importsLinesWithTheirOwnEndWhenTheFileHasIt() throws IOException {
    seeder.importFrom(new ClassPathResource("seed/test-clips.json"));

    assertThat(clipService.search(null, null, null, 0, ClipService.PAGE_SIZE).items())
        .filteredOn(clip -> clip.youtubeVideoId().equals("TESTVIDEO02"))
        .singleElement()
        .satisfies(clip -> {
          assertThat(clip.lines()).hasSize(2);
          assertThat(clip.lines().get(0).endSeconds()).isEqualByComparingTo("48.3");
          assertThat(clip.lines().get(0).exactEnd()).isTrue();
          assertThat(clip.lines().get(1).endSeconds()).isEqualByComparingTo("52");
          assertThat(clip.lines().get(1).exactEnd()).isFalse();
        });
  }

  @Test
  void refusesTheExampleFileBecauseItStillHasPlaceholders() {
    assertThatThrownBy(() -> seeder.importFrom(new ClassPathResource("seed/clips.example.json")))
        .isInstanceOf(IllegalStateException.class)
        .hasMessageContaining("REPLACE_ME");

    assertThat(clips.count()).isZero();
  }

  @Test
  void importsEachBatchOnlyOnceSoDeletedClipsDoNotComeBack() throws IOException {
    seeder.importNewBatches("classpath:seed/test-batches/*.json");
    assertThat(clips.count()).isEqualTo(1);

    clips.deleteAll();
    seeder.importNewBatches("classpath:seed/test-batches/*.json");

    assertThat(clips.count()).isZero();
    assertThat(jdbc.queryForList("SELECT name FROM seed_batches", String.class))
        .containsExactly("2026-01-01-one.json");
  }

  @Test
  void aBrokenBatchImportsNothingAndIsNotMarkedAsDone() {
    assertThatThrownBy(() -> seeder.importNewBatches("classpath:seed/bad-batches/*.json"))
        .hasMessageContaining("Unknown collection");

    assertThat(clips.count()).isZero();
    assertThat(jdbc.queryForObject("SELECT count(*) FROM seed_batches", Integer.class)).isZero();
  }

  @Test
  void theRealSeedIsValidAndOnlyHasVoiceScenes() throws IOException {
    seeder.importFrom(new ClassPathResource("seed/clips.json"));

    assertThat(clips.count()).isEqualTo(4);
    assertThat(clips.findAll()).allMatch(Clip::isVoiceScene);
    // La voz del navegador necesita el texto de cada línea; los clips con vídeo nunca lo llevan.
    assertThat(clipService.demo())
        .singleElement()
        .satisfies(clip -> {
          assertThat(clip.youtubeVideoId()).isNull();
          assertThat(clip.lines()).allSatisfy(line -> assertThat(line.spoken()).isNotBlank());
        });
  }
}
