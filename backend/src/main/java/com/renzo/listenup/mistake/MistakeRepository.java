package com.renzo.listenup.mistake;

import com.renzo.listenup.mistake.Mistake.Source;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface MistakeRepository extends JpaRepository<Mistake, Long> {

  Optional<Mistake> findByUserIdAndSourceAndTopicAndItem(
      UUID userId, Source source, String topic, String item);

  List<Mistake> findByUserIdOrderByLastWrongAtDesc(UUID userId, Pageable page);

  List<Mistake> findByUserIdAndSourceAndMasteredAtIsNullOrderByNextReviewAtAsc(
      UUID userId, Source source);
}
