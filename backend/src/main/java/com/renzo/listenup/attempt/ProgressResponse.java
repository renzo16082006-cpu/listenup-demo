package com.renzo.listenup.attempt;

import java.time.Instant;
import java.util.List;

/**
 * Progreso de un usuario.
 *
 * @param clipsCompleted clips distintos superados al menos una vez
 * @param attempts intentos totales (cada "Check" o "Show answer")
 * @param passedAttempts intentos superados
 * @param averageAccuracy precisión media de todos los intentos, entre 0 y 1
 * @param recent los 10 últimos intentos, del más nuevo al más viejo
 */
public record ProgressResponse(
    long clipsCompleted,
    long attempts,
    long passedAttempts,
    double averageAccuracy,
    List<RecentAttempt> recent) {

  /**
   * @param clipTitle título del clip, o {@code null} si no tiene
   */
  public record RecentAttempt(
      long clipId,
      String clipTitle,
      double accuracy,
      boolean passed,
      boolean answerShown,
      Instant createdAt) {

    static RecentAttempt from(Attempt attempt) {
      return new RecentAttempt(
          attempt.getClipId(),
          attempt.getClipTitle(),
          attempt.getAccuracy(),
          attempt.isPassed(),
          attempt.isAnswerShown(),
          attempt.getCreatedAt());
    }
  }
}
