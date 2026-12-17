package com.renzo.listenup.clip;

import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface ClipRepository extends JpaRepository<Clip, Long>, JpaSpecificationExecutor<Clip> {

  List<Clip> findTop3ByDemoTrueOrderByIdAsc();

  boolean existsByCollectionId(Long collectionId);

  long countByCollectionId(Long collectionId);

  Page<Clip> findByTimingReviewed(boolean timingReviewed, Pageable pageable);

  /** ¿Es el texto de una escena o de una de sus líneas? Lo usa la traducción automática. */
  @Query(
      value =
          "SELECT EXISTS (SELECT 1 FROM clips WHERE trim(transcript) = :text"
              + " UNION ALL SELECT 1 FROM clip_lines WHERE trim(line_text) = :text)",
      nativeQuery = true)
  boolean isSceneText(String text);

  /** ponytail: ORDER BY random() recorre toda la tabla; vale para miles de clips. */
  @Query(value = "SELECT * FROM clips ORDER BY random() LIMIT :count", nativeQuery = true)
  List<Clip> findRandom(int count);

  /** Filtro del catálogo. Un parámetro {@code null} significa "sin filtrar por ese campo". */
  static Specification<Clip> matching(Long collectionId, Level level, Accent accent) {
    return (clip, query, builder) -> {
      List<Predicate> conditions = new ArrayList<>();
      if (collectionId != null) {
        conditions.add(builder.equal(clip.get("collection").get("id"), collectionId));
      }
      if (level != null) {
        conditions.add(builder.equal(clip.get("level"), level));
      }
      if (accent != null) {
        conditions.add(builder.equal(clip.get("accent"), accent));
      }
      return builder.and(conditions.toArray(Predicate[]::new));
    };
  }
}
