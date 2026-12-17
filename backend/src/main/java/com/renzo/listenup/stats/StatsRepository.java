package com.renzo.listenup.stats;

import com.renzo.listenup.activity.Activity;
import com.renzo.listenup.attempt.Attempt;
import com.renzo.listenup.stats.StatsCalculator.AttemptPoint;
import com.renzo.listenup.stats.StatsResponse.WordCount;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

/** Consultas de solo lectura sobre los intentos, para las estadísticas. */
interface StatsRepository extends Repository<Attempt, Long> {

  // ponytail: carga todos los intentos del usuario (3 números por fila); vale para miles de
  // intentos. Si algún día son cientos de miles, agrupar por día en SQL.
  @Query(
      "select new com.renzo.listenup.stats.StatsCalculator$AttemptPoint(a.createdAt, a.accuracy,"
          + " a.xp, 'DICTATION') from Attempt a where a.user.id = :userId")
  List<AttemptPoint> findAttemptPoints(UUID userId);

  /** Gramática, tarjetas y sonidos: cuentan para la racha y el XP, no para la precisión. */
  @Query(
      "select new com.renzo.listenup.stats.StatsRepository$ActivityPoint(a.createdAt, a.xp, a.kind)"
          + " from Activity a where a.user.id = :userId")
  List<ActivityPoint> findActivityPoints(UUID userId);

  /** Una actividad tal como sale de la consulta; el controlador la convierte en AttemptPoint. */
  record ActivityPoint(Instant createdAt, int xp, Activity.Kind kind) {
    AttemptPoint toPoint() {
      return new AttemptPoint(createdAt, null, xp, kind.name());
    }
  }

  @Query(
      "select new com.renzo.listenup.stats.StatsResponse$WordCount(w, count(a)) from Attempt a"
          + " join a.missedWords w where a.user.id = :userId group by w order by count(a) desc, w")
  List<WordCount> findMostMissedWords(UUID userId, Limit limit);
}
