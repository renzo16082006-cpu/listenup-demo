package com.renzo.listenup.vocabulary;

import java.time.Instant;

/**
 * @param nextReviewAt cuándo vuelve a tocar la tarjeta; {@code null} si toca ya o si está aprendida
 *     (caja 5)
 */
public record VocabularyResponse(
    long id,
    String word,
    String translation,
    String exampleSentence,
    Long clipId,
    Instant createdAt,
    int box,
    Instant nextReviewAt) {

  static VocabularyResponse from(VocabularyEntry entry) {
    return new VocabularyResponse(
        entry.getId(),
        entry.getWord(),
        entry.getTranslation(),
        entry.getExampleSentence(),
        entry.getClipId(),
        entry.getCreatedAt(),
        entry.getBox(),
        entry.getNextReviewAt());
  }
}
