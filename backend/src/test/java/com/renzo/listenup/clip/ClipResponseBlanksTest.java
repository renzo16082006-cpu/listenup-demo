package com.renzo.listenup.clip;

import static org.assertj.core.api.Assertions.assertThat;

import com.renzo.listenup.clip.ClipResponse.Blank;
import java.util.List;
import org.junit.jupiter.api.Test;

class ClipResponseBlanksTest {

  @Test
  void hidesLettersAndNumbersButKeepsPunctuation() {
    assertThat(ClipResponse.blanks(List.of("Don't go, Jim! It's 4 o'clock."), List.of()).getFirst())
        .extracting(Blank::mask)
        .containsExactly("___'_", "__,", "___!", "__'_", "_", "_'_____.");
  }

  @Test
  void placesEachHintOnTheFirstMatchingWordAcrossLines() {
    List<List<Blank>> lines =
        ClipResponse.blanks(List.of("Left! Left,", "Sam. Left!"), List.of("sam", "left", "left"));

    assertThat(lines.get(0)).extracting(Blank::hint).containsExactly(1, 2);
    assertThat(lines.get(1)).extracting(Blank::hint).containsExactly(0, null);
  }

  @Test
  void neverContainsTheWords() {
    String transcript = "We are finally going to paint the kitchen.";

    assertThat(ClipResponse.blanks(List.of(transcript), List.of()).toString())
        .doesNotContain("finally", "paint", "kitchen");
  }

  @Test
  void givesAwayInterjectionsSoNobodyHasToTypeThem() {
    List<Blank> blanks =
        ClipResponse.blanks(List.of("Oh, uh, Uh-huh! Hmm... Ohhh okay. Whoa, ha ha."), List.of())
            .getFirst();

    assertThat(blanks)
        .extracting(Blank::given)
        .containsExactly("Oh", "uh", "Uh-huh", "Hmm", "Ohhh", null, "Whoa", "ha", "ha");
  }

  @Test
  void realWordsAreNeverGivenAway() {
    assertThat(
            ClipResponse.blanks(List.of("Oh no, who has my hat? Uhm, hum. Get 'er."), List.of())
                .getFirst())
        .extracting(Blank::given)
        .containsExactly("Oh", null, null, null, null, null, "Uhm", null, null, null);
  }
}
