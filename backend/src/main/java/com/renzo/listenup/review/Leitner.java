package com.renzo.listenup.review;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Sistema Leitner de 5 cajas. Cada clip fallado entra en la caja 1. Cada vez que se acierta en su
 * repaso sube una caja y tarda más en volver (1, 3, 7 y 14 días); en la caja 5 se da por aprendido.
 * Un fallo lo devuelve siempre a la caja 1.
 */
public final class Leitner {

  public static final int FIRST_BOX = 1;
  public static final int LEARNED_BOX = 5;

  /** Tiempo hasta el siguiente repaso para las cajas 1 a 4. */
  private static final List<Duration> INTERVALS =
      List.of(Duration.ofDays(1), Duration.ofDays(3), Duration.ofDays(7), Duration.ofDays(14));

  private Leitner() {}

  public static int nextBox(int box, boolean passed) {
    return passed ? Math.min(box + 1, LEARNED_BOX) : FIRST_BOX;
  }

  /**
   * Cuándo toca repasar un clip que acaba de entrar en {@code box}; {@code null} si ya está
   * aprendido.
   */
  public static Instant nextReview(int box, Instant now) {
    return box == LEARNED_BOX ? null : now.plus(INTERVALS.get(box - 1));
  }
}
