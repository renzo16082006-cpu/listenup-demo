package com.renzo.listenup.activity;

import java.time.Instant;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ActivityRepository extends JpaRepository<Activity, Long> {

  long countByUserIdAndKindAndCreatedAtAfter(UUID userId, Activity.Kind kind, Instant since);
}
