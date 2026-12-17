package com.renzo.listenup.review;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ReviewItemRepository extends JpaRepository<ReviewItem, Long> {

  Optional<ReviewItem> findByUserIdAndClipId(UUID userId, Long clipId);

  List<ReviewItem> findByUserIdAndNextReviewAtLessThanEqualOrderByNextReviewAtAsc(
      UUID userId, Instant now);
}
