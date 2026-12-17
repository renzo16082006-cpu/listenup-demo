package com.renzo.listenup.stats;

import static org.assertj.core.api.Assertions.assertThat;

import com.renzo.listenup.stats.StatsCalculator.AttemptPoint;
import com.renzo.listenup.stats.StatsResponse.DayStats;
import com.renzo.listenup.stats.StatsResponse.WeekStats;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class StatsCalculatorTest {

  // Sábado.
  private static final LocalDate TODAY = LocalDate.of(2026, 11, 14);
  private static final ZoneId MADRID = ZoneId.of("Europe/Madrid");

  @Test
  void streakCountsConsecutiveDaysUntilToday() {
    Set<LocalDate> days = Set.of(TODAY, TODAY.minusDays(1), TODAY.minusDays(2), TODAY.minusDays(4));

    assertThat(StatsCalculator.streak(days, TODAY)).isEqualTo(3);
  }

  @Test
  void streakStaysAliveUntilTheEndOfTodayIfYesterdayCounted() {
    Set<LocalDate> days = Set.of(TODAY.minusDays(1), TODAY.minusDays(2));

    assertThat(StatsCalculator.streak(days, TODAY)).isEqualTo(2);
  }

  @Test
  void streakIsZeroAfterMissingADay() {
    assertThat(StatsCalculator.streak(Set.of(TODAY.minusDays(2)), TODAY)).isZero();
    assertThat(StatsCalculator.streak(Set.of(), TODAY)).isZero();
  }

  @Test
  void weeksGroupAttemptsFromMondayToSundayInTheUserTimeZone() {
    List<AttemptPoint> attempts =
        List.of(
            // Lunes 9 a las 00:30 en Madrid, pero aún domingo 8 en UTC: cuenta en la semana del 9.
            new AttemptPoint(Instant.parse("2026-11-08T23:30:00Z"), 1.0, 20, "DICTATION"),
            new AttemptPoint(Instant.parse("2026-11-14T12:00:00Z"), 0.5, 0, "DICTATION"),
            new AttemptPoint(Instant.parse("2026-11-03T12:00:00Z"), 0.8, 10, "DICTATION"),
            // Más de 8 semanas atrás: no aparece.
            new AttemptPoint(Instant.parse("2026-01-05T12:00:00Z"), 1.0, 20, "DICTATION"));

    List<WeekStats> weeks = StatsCalculator.weeks(attempts, TODAY, MADRID);

    assertThat(weeks).hasSize(8);
    assertThat(weeks.getLast()).isEqualTo(new WeekStats(LocalDate.of(2026, 11, 9), 2, 0.75, 20));
    assertThat(weeks.get(6)).isEqualTo(new WeekStats(LocalDate.of(2026, 11, 2), 1, 0.8, 10));
    assertThat(weeks.getFirst()).isEqualTo(new WeekStats(LocalDate.of(2026, 9, 21), 0, 0, 0));
  }

  @Test
  void longestStreakIsTheLongestRunOfDaysEver() {
    Set<LocalDate> days =
        Set.of(
            TODAY.minusDays(20),
            TODAY.minusDays(19),
            TODAY.minusDays(18),
            TODAY.minusDays(17),
            TODAY.minusDays(5),
            TODAY);

    assertThat(StatsCalculator.longestStreak(days)).isEqualTo(4);
    assertThat(StatsCalculator.longestStreak(Set.of())).isZero();
  }

  @Test
  void daysCoverSixteenFullWeeksUntilTodayWithTheAttemptsOfEachDay() {
    Instant todayNoon = TODAY.atTime(12, 0).atZone(MADRID).toInstant();
    List<AttemptPoint> attempts =
        List.of(
            new AttemptPoint(todayNoon, 1.0, 10, "DICTATION"),
            new AttemptPoint(todayNoon, 0.5, 5, "DICTATION"),
            new AttemptPoint(todayNoon.minusSeconds(86_400 * 3), 1.0, 10, "DICTATION"));

    List<DayStats> days = StatsCalculator.days(attempts, TODAY, MADRID);

    // Empieza en lunes, 15 semanas antes de la actual, y acaba hoy (sábado).
    assertThat(days.getFirst().date()).isEqualTo(LocalDate.of(2026, 7, 27));
    assertThat(days.getLast()).isEqualTo(new DayStats(TODAY, 2));
    assertThat(days).hasSize(15 * 7 + 6);
    assertThat(days.get(days.size() - 4)).isEqualTo(new DayStats(TODAY.minusDays(3), 1));
  }
}
