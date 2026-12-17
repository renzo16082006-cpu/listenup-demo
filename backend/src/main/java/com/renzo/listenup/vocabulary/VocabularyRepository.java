package com.renzo.listenup.vocabulary;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface VocabularyRepository extends JpaRepository<VocabularyEntry, Long> {

  List<VocabularyEntry> findByUserIdOrderByCreatedAtDescIdDesc(UUID userId);

  boolean existsByUserIdAndWord(UUID userId, String word);

  long countByUserId(UUID userId);

  Optional<VocabularyEntry> findByIdAndUserId(Long id, UUID userId);

  /**
   * Tarjetas que tocan: no aprendidas y con la fecha pasada (o sin fecha), las más antiguas antes.
   */
  @Query(
      "select v from VocabularyEntry v where v.user.id = :userId and v.box < 5"
          + " and (v.nextReviewAt is null or v.nextReviewAt <= :now)"
          + " order by v.nextReviewAt asc nulls first, v.id")
  List<VocabularyEntry> findDue(UUID userId, Instant now);
}
