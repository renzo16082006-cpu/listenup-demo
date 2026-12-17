package com.renzo.listenup.attempt;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface AttemptRepository extends JpaRepository<Attempt, Long> {

  long countByUserId(UUID userId);

  long countByUserIdAndPassedTrue(UUID userId);

  @Query("select count(distinct a.clip.id) from Attempt a where a.user.id = :userId and a.passed")
  long countPassedClips(UUID userId);

  @Query("select coalesce(avg(a.accuracy), 0) from Attempt a where a.user.id = :userId")
  double averageAccuracy(UUID userId);

  List<Attempt> findTop10ByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

  /** Clips que el usuario todavía no ha superado, en orden; {@code collectionId} es opcional. */
  @Query(
      """
      select c.id from Clip c
      where (:collectionId is null or c.collection.id = :collectionId)
        and not exists (
          select a from Attempt a where a.clip = c and a.user.id = :userId and a.passed)
      order by c.id\
      """)
  List<Long> findClipsNotPassed(UUID userId, Long collectionId, Limit limit);

  /**
   * Como {@link #findClipsNotPassed} en todo el catálogo, pero de más fácil a más difícil: el nivel
   * se guarda como texto ("A1", "A2", "B1"...) y por orden alfabético ya va de A1 a C2.
   */
  @Query(
      """
      select c.id from Clip c
      where not exists (
          select a from Attempt a where a.clip = c and a.user.id = :userId and a.passed)
      order by c.level, c.id\
      """)
  List<Long> findEasiestClipsNotPassed(UUID userId, Limit limit);
}
