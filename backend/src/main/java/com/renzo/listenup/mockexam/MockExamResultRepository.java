package com.renzo.listenup.mockexam;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface MockExamResultRepository extends JpaRepository<MockExamResult, Long> {

  List<MockExamResult> findTop20ByUserIdOrderByCreatedAtDesc(UUID userId);

  /** Borra una nota solo si es de ese usuario; devuelve cuántas borró (0 o 1). */
  long deleteByIdAndUserId(Long id, UUID userId);
}
