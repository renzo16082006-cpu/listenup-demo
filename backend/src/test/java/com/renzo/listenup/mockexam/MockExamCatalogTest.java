package com.renzo.listenup.mockexam;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.renzo.listenup.mockexam.MockExam.Item;
import com.renzo.listenup.mockexam.MockExam.ItemType;
import com.renzo.listenup.mockexam.MockExam.Paper;
import com.renzo.listenup.mockexam.MockExam.Part;
import java.util.List;
import org.junit.jupiter.api.Test;

class MockExamCatalogTest {

  @Test
  void aTransformationHasTwoToFiveWordsWithTheKeyWordUnchanged() {
    assertThat(MockExamCatalog.isTransformation("wishes she had studied", "WISHES")).isTrue();
    // A contraction counts as two words, as in Cambridge.
    assertThat(MockExamCatalog.isTransformation("didn't need to bring", "NEED")).isTrue();
    assertThat(MockExamCatalog.isTransformation("needn't have brought", "NEED")).isTrue();
    assertThat(MockExamCatalog.isTransformation("since the last time I went", "LAST")).isFalse();
    assertThat(MockExamCatalog.isTransformation("wished she had studied", "WISHES")).isFalse();
    assertThat(MockExamCatalog.isTransformation("wishes", "WISHES")).isFalse();
  }

  @Test
  void aTransformationWithoutItsGapOrWithABadAnswerStopsTheStart() {
    assertThatThrownBy(
            () -> MockExamCatalog.validate(exam(0.6, "Sara harder.", "wishes she had studied")))
        .isInstanceOf(IllegalStateException.class);
    assertThatThrownBy(() -> MockExamCatalog.validate(exam(0.6, "Sara ____ harder.", "regrets")))
        .isInstanceOf(IllegalStateException.class);
    assertThatThrownBy(() ->
            MockExamCatalog.validate(exam(60.0, "Sara ____ harder.", "wishes she had studied")))
        .isInstanceOf(IllegalStateException.class);
    MockExamCatalog.validate(exam(0.6, "Sara ____ harder.", "wishes she had studied"));
  }

  @Test
  void theVersionsOfAPartMustBeWorthTheSame() {
    MockExam exam = exam(0.6, "Sara ____ harder.", "wishes she had studied");
    Part part = exam.papers().getFirst().parts().getFirst();
    Part cheaper = new Part("part4b", "Part 4", "", null, null, null, List.of(), null, null, false);
    Part withVersion =
        new Part(
            "part4", "Part 4", "", null, null, null, part.items(), List.of(cheaper), null, false);

    assertThatThrownBy(() ->
            MockExamCatalog.validate(
                new MockExam(
                    "test",
                    "Test",
                    "B2",
                    0.6,
                    List.of(new Paper("reading", "Reading", 75, List.of(withVersion))),
                    null)))
        .isInstanceOf(IllegalStateException.class);
  }

  private static MockExam exam(double passMark, String sentence, String answer) {
    Item item =
        new Item(
            "r29",
            ItemType.TRANSFORMATION,
            "Sara regrets not studying harder.",
            null,
            List.of(answer),
            "Wish + past perfect.",
            null,
            null,
            null,
            "WISHES",
            sentence,
            2);
    Part part = new Part("part4", "Part 4", "", null, null, null, List.of(item), null, null, false);
    return new MockExam(
        "test",
        "Test",
        "B2",
        passMark,
        List.of(new Paper("reading", "Reading", 75, List.of(part))),
        null);
  }
}
