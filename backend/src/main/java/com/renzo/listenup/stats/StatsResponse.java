package com.renzo.listenup.stats;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Estadísticas de un usuario.
 *
 * @param streakDays días seguidos practicando
 * @param totalXp XP acumulado
 * @param mostMissedWords las 10 palabras que más falla, de más a menos
 * @param weeks progreso de las últimas 8 semanas, de la más antigua a la actual
 * @param longestStreak la racha más larga que ha tenido nunca
 * @param days intentos de cada día de las últimas 16 semanas (desde un lunes hasta hoy), para el
 *     calendario de actividad
 * @param today lo practicado hoy por tipo (DICTATION, GRAMMAR, CARDS, SOUNDS); solo los que hay
 * @param todayXp el XP ganado hoy (la portada lo enseña junto al saludo)
 */
public record StatsResponse(
    int streakDays,
    long totalXp,
    List<WordCount> mostMissedWords,
    List<WeekStats> weeks,
    int longestStreak,
    List<DayStats> days,
    Map<String, Long> today,
    long todayXp) {

  public record DayStats(LocalDate date, int attempts) {}

  public record WordCount(String word, Long count) {}

  /**
   * @param weekStart lunes de esa semana
   */
  public record WeekStats(LocalDate weekStart, int attempts, double averageAccuracy, int xp) {}
}
