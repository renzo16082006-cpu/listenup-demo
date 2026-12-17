package com.renzo.listenup.attempt;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface LineRevealRepository extends JpaRepository<LineReveal, Long> {

  boolean existsByUserIdAndClipIdAndLine(UUID userId, Long clipId, int line);

  /** Partes de la escena que el usuario ha visto con "Show answer". */
  @Query(
      "select reveal.line from LineReveal reveal"
          + " where reveal.user.id = :userId and reveal.clip.id = :clipId")
  List<Integer> findLines(UUID userId, Long clipId);

  /**
   * Borra las partes reveladas de la escena y devuelve cuántas eran. Es un DELETE directo, no un
   * borrado derivado: Hibernate ejecuta los INSERT antes que los DELETE pendientes, así que volver
   * a guardar las mismas partes en la misma transacción (otro fallo seguido) chocaría con el
   * UNIQUE.
   */
  @Modifying
  @Query(
      "delete from LineReveal reveal where reveal.user.id = :userId and reveal.clip.id = :clipId")
  int deleteByUserIdAndClipId(UUID userId, Long clipId);
}
