package com.renzo.listenup.clip;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class YouTubeUrlParserTest {

  /** Identificador inventado, solo con el formato correcto (11 caracteres). */
  private static final String ID = "aB3_dE-6789";

  @ParameterizedTest
  @ValueSource(
      strings = {
        "aB3_dE-6789",
        "  aB3_dE-6789  ",
        "https://www.youtube.com/watch?v=aB3_dE-6789",
        "http://youtube.com/watch?v=aB3_dE-6789",
        "https://m.youtube.com/watch?v=aB3_dE-6789",
        "https://music.youtube.com/watch?v=aB3_dE-6789",
        "https://www.youtube.com/watch?t=42s&v=aB3_dE-6789&list=PL123",
        "https://youtu.be/aB3_dE-6789",
        "https://youtu.be/aB3_dE-6789?t=30",
        "https://www.youtube.com/embed/aB3_dE-6789",
        "https://www.youtube-nocookie.com/embed/aB3_dE-6789?start=5",
        "https://www.youtube.com/shorts/aB3_dE-6789",
        "https://www.youtube.com/live/aB3_dE-6789",
        "https://WWW.YOUTUBE.COM/watch?v=aB3_dE-6789",
      })
  void extractsTheVideoId(String input) {
    assertThat(YouTubeUrlParser.videoId(input)).contains(ID);
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(
      strings = {
        "   ",
        "REPLACE_ME",
        "not a url",
        "https://www.youtube.com/",
        "https://www.youtube.com/watch",
        "https://www.youtube.com/watch?list=PL123",
        "https://www.youtube.com/watch?v=too-short",
        "https://www.youtube.com/channel/aB3_dE-6789",
        "https://vimeo.com/watch?v=aB3_dE-6789",
        "https://evil.example/youtube.com/watch?v=aB3_dE-6789",
        "https://notyoutube.com/watch?v=aB3_dE-6789",
        "ftp://youtube.com/watch?v=aB3_dE-6789",
        "https://youtu.be/",
      })
  void rejectsAnythingThatIsNotAYouTubeVideo(String input) {
    assertThat(YouTubeUrlParser.videoId(input)).isEmpty();
  }
}
