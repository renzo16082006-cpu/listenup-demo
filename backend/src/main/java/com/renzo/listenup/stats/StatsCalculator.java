package com.renzo.listenup.stats;

import com.renzo.listenup.stats.StatsResponse.DayStats;
import com.renzo.listenup.stats.StatsResponse.WeekStats;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Cálculos de estadísticas sin base de datos (funciones puras, fáciles de probar). Es pública solo
 * porque Hibernate crea {@link AttemptPoint} por reflexión desde la consulta.
 */
public final class StatsCalculator {

  static final int WEEKS = 8;
  static final int CALENDAR_WEEKS = 16;

  /**
   * Un intento (o una actividad) reducido a lo que necesitan las estadísticas.
   *
   * @param accuracy precisión del dictado; {@code null} en lo que no es un dictado (gramática,
   *     tarjetas, sonidos), que cuenta para la racha y el XP pero no para la precisión
   * @param kind qué se practicó: {@code DICTATION}, {@code GRAMMAR}, {@code CARDS} o {@code SOUNDS}
   */
  public record AttemptPoint(Instant createdAt, Double accuracy, int xp, String kind) {}

  /** Lo practicado hoy, por tipo: el plan de la portada marca así lo que ya está hecho. */
  static Map<String, Long> today(List<AttemptPoint> points, LocalDate today, ZoneId zone) {
    return points.stream()
        .filter(point -> point.createdAt().atZone(zone).toLocalDate().equals(today))
        .collect(Collectors.groupingBy(AttemptPoint::kind, Collectors.counting()));
  }

  private StatsCalculator() {}

  /**
   * Racha: días seguidos con al menos un intento, contando hacia atrás desde hoy. Si hoy aún no ha
   * practicado pero ayer sí, la racha sigue viva (todavía tiene el día de hoy para mantenerla).
   */
  static int streak(Set<LocalDate> practiceDays, LocalDate today) {
    LocalDate day = practiceDays.contains(today) ? today : today.minusDays(1);
    int streak = 0;
    while (practiceDays.contains(day)) {
      streak++;
      day = day.minusDays(1);
    }
    return streak;
  }

  /** La racha más larga de días seguidos con algún intento. */
  static int longestStreak(Set<LocalDate> practiceDays) {
    int longest = 0;
    for (LocalDate day : practiceDays) {
      if (!practiceDays.contains(day.minusDays(1))) {
        int length = 0;
        while (practiceDays.contains(day.plusDays(length))) {
          length++;
        }
        longest = Math.max(longest, length);
      }
    }
    return longest;
  }

  /**
   * Intentos por día desde el lunes de hace {@link #CALENDAR_WEEKS} semanas (contando la actual)
   * hasta hoy, también los días sin ninguno.
   */
  static List<DayStats> days(List<AttemptPoint> attempts, LocalDate today, ZoneId zone) {
    LocalDate first =
        today
            .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
            .minusWeeks(CALENDAR_WEEKS - 1);
    Map<LocalDate, Long> perDay =
        attempts.stream()
            .collect(
                Collectors.groupingBy(
                    attempt -> attempt.createdAt().atZone(zone).toLocalDate(),
                    Collectors.counting()));
    return first
        .datesUntil(today.plusDays(1))
        .map(day -> new DayStats(day, perDay.getOrDefault(day, 0L).intValue()))
        .toList();
  }

  /** Las últimas {@link #WEEKS} semanas (de lunes a domingo), de la más antigua a la actual. */
  static List<WeekStats> weeks(List<AttemptPoint> attempts, LocalDate today, ZoneId zone) {
    LocalDate currentWeek = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    List<WeekStats> weeks = new ArrayList<>();
    for (int ago = WEEKS - 1; ago >= 0; ago--) {
      LocalDate start = currentWeek.minusWeeks(ago);
      List<AttemptPoint> inWeek =
          attempts.stream()
              .filter(attempt -> weekOf(attempt.createdAt(), zone).equals(start))
              .toList();
      double accuracy =
          inWeek.stream()
              .map(AttemptPoint::accuracy)
              .filter(Objects::nonNull)
              .mapToDouble(Double::doubleValue)
              .average()
              .orElse(0);
      int xp = inWeek.stream().mapToInt(AttemptPoint::xp).sum();
      weeks.add(new WeekStats(start, inWeek.size(), accuracy, xp));
    }
    return weeks;
  }

  private static LocalDate weekOf(Instant instant, ZoneId zone) {
    return instant
        .atZone(zone)
        .toLocalDate()
        .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
  }
}
