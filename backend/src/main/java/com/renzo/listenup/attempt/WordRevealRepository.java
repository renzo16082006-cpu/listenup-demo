package com.renzo.listenup.attempt;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface WordRevealRepository extends JpaRepository<WordReveal, Long> {

  boolean existsByUserIdAndClipIdAndLineAndWord(UUID userId, Long clipId, int line, int word);

  /** Borra las palabras pedidas de la escena y devuelve cuántas eran (ver LineRevealRepository). */
  @Modifying
  @Query(
      "delete from WordReveal reveal where reveal.user.id = :userId and reveal.clip.id = :clipId")
  int deleteByUserIdAndClipId(UUID userId, Long clipId);
}
