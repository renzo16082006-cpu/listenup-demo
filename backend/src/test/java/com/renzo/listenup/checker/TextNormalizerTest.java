package com.renzo.listenup.checker;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;

class TextNormalizerTest {

  private final TextNormalizer normalizer = new TextNormalizer();

  @Test
  void lowercasesAndRemovesPunctuation() {
    assertThat(normalizer.variants("Hello, World! How; are: \"you\"?"))
        .containsExactly(List.of("hello", "world", "how", "are", "you"));
  }

  @Test
  void collapsesExtraWhitespace() {
    assertThat(normalizer.variants("  hello \t  world \n"))
        .containsExactly(List.of("hello", "world"));
  }

  @Test
  void returnsOneEmptyVariantForNullOrBlankText() {
    assertThat(normalizer.variants(null)).containsExactly(List.of());
    assertThat(normalizer.variants("   ")).containsExactly(List.of());
    assertThat(normalizer.variants("...!?")).containsExactly(List.of());
  }

  @Test
  void treatsTypographicApostrophesLikePlainOnes() {
    assertThat(normalizer.variants("I’m here")).isEqualTo(normalizer.variants("I'm here"));
  }

  @Test
  void expandsContractions() {
    assertThat(normalizer.variants("I'm sure they don't"))
        .containsExactly(List.of("i", "am", "sure", "they", "do", "not"));
  }

  @Test
  void expandsInformalForms() {
    assertThat(normalizer.variants("I'm gonna go"))
        .containsExactly(List.of("i", "am", "going", "to", "go"));
  }

  @Test
  void writesCannotAndCantTheSameWay() {
    assertThat(normalizer.variants("cannot")).isEqualTo(normalizer.variants("can't"));
  }

  @Test
  void givesOneVariantPerMeaningOfAnAmbiguousContraction() {
    assertThat(normalizer.variants("He's here"))
        .containsExactly(List.of("he", "is", "here"), List.of("he", "has", "here"));
  }

  @Test
  void keepsPossessivesUntouched() {
    assertThat(normalizer.variants("John's car")).containsExactly(List.of("john's", "car"));
  }

  @Test
  void removesQuotesAroundWords() {
    assertThat(normalizer.variants("She said 'hello'"))
        .containsExactly(List.of("she", "said", "hello"));
  }

  @Test
  void splitsHyphenatedWords() {
    assertThat(normalizer.variants("a well-known song"))
        .containsExactly(List.of("a", "well", "known", "song"));
  }

  @Test
  void writesSmallNumbersAsWords() {
    assertThat(normalizer.variants("0 or 2 or 20"))
        .containsExactly(List.of("zero", "or", "two", "or", "twenty"));
  }

  @Test
  void keepsNumbersAboveTwentyAsDigits() {
    assertThat(normalizer.variants("21 days in 1999"))
        .containsExactly(List.of("21", "days", "in", "1999"));
  }

  @Test
  void limitsTheNumberOfVariants() {
    String manyAmbiguousWords = "he's she's it's that's there's here's what's who's";

    List<List<String>> variants = normalizer.variants(manyAmbiguousWords);

    assertThat(variants).hasSizeLessThanOrEqualTo(TextNormalizer.MAX_VARIANTS);
    assertThat(variants).allSatisfy(variant -> assertThat(variant).hasSize(16));
  }
}
