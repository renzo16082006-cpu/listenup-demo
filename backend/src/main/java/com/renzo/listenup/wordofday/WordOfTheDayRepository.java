package com.renzo.listenup.wordofday;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface WordOfTheDayRepository extends JpaRepository<WordOfTheDay, Long> {

  /**
   * Primer clip cuya frase contiene la palabra completa ({@code \m} y {@code \M} son los límites de
   * palabra en las expresiones regulares de PostgreSQL; {@code ~*} ignora mayúsculas).
   */
  @Query(
      value =
          "SELECT id FROM clips WHERE transcript ~* ('\\m' || :word || '\\M') ORDER BY id LIMIT 1",
      nativeQuery = true)
  Optional<Long> findClipContaining(String word);
}
