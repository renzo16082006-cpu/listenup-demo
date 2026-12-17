package com.renzo.listenup.exam;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ExamResultRepository extends JpaRepository<ExamResult, Long> {

  List<ExamResult> findTop10ByUserIdOrderByCreatedAtDesc(UUID userId);
}
