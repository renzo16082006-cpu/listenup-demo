package com.renzo.listenup.attempt;

/**
 * Puntos de experiencia (XP) de un intento.
 *
 * <ul>
 *   <li>Sin superar el clip (o con "Show answer"): 0 XP.
 *   <li>Superado: {@code 20 × precisión}, menos 2 por cada pista extra y 1 por cada repetición a
 *       partir de la cuarta. Nunca menos de 5: superar un clip siempre tiene premio.
 * </ul>
 */
final class XpCalculator {

  static final int MAX_XP = 20;
  static final int MIN_XP_WHEN_PASSED = 5;
  static final int HINT_PENALTY = 2;
  static final int FREE_REPLAYS = 3;

  private XpCalculator() {}

  static int xpFor(double accuracy, boolean passed, int hintsUsed, int replays) {
    if (!passed) {
      return 0;
    }
    long xp =
        Math.round(accuracy * MAX_XP)
            - (long) HINT_PENALTY * hintsUsed
            - Math.max(0, replays - FREE_REPLAYS);
    return (int) Math.max(MIN_XP_WHEN_PASSED, xp);
  }
}
