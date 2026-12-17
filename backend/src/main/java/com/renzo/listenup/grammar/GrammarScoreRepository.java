package com.renzo.listenup.grammar;

import com.renzo.listenup.grammar.GrammarTopic.Difficulty;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface GrammarScoreRepository extends JpaRepository<GrammarScore, Long> {

  List<GrammarScore> findByUserId(UUID userId);

  Optional<GrammarScore> findByUserIdAndTopicSlugAndDifficultyAndStep(
      UUID userId, String topicSlug, Difficulty difficulty, int step);

  List<GrammarScore> findByUserIdAndTopicSlugAndDifficulty(
      UUID userId, String topicSlug, Difficulty difficulty);
}
