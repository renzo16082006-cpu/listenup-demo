package com.renzo.listenup.mockexam;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface MockExamMistakeRepository extends JpaRepository<MockExamMistake, Long> {

  List<MockExamMistake> findByUserIdAndExamIdAndPaperIdAndItemIdIn(
      UUID userId, String examId, String paperId, Collection<String> itemIds);

  List<MockExamMistake> findByUserIdAndNextReviewAtBeforeOrderByExamIdAscPaperIdAsc(
      UUID userId, Instant now);
}
