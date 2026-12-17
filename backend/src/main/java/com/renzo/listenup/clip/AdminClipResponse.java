package com.renzo.listenup.clip;

import java.math.BigDecimal;
import java.util.List;

/** Clip completo, con la transcripción. Solo lo devuelven los endpoints de administración. */
public record AdminClipResponse(
    Long id,
    Long collectionId,
    String collectionName,
    String title,
    String youtubeVideoId,
    BigDecimal startSeconds,
    BigDecimal endSeconds,
    String transcript,
    Level level,
    Accent accent,
    String sourceName,
    String sourceUrl,
    boolean demo,
    List<String> hints,
    List<ClipLineRequest> lines,
    boolean timingReviewed) {

  static AdminClipResponse from(Clip clip) {
    return new AdminClipResponse(
        clip.getId(),
        clip.getCollection().getId(),
        clip.getCollection().getName(),
        clip.getTitle(),
        clip.getYoutubeVideoId(),
        clip.getStartSeconds(),
        clip.getEndSeconds(),
        clip.getTranscript(),
        clip.getLevel(),
        clip.getAccent(),
        clip.getSourceName(),
        clip.getSourceUrl(),
        clip.isDemo(),
        List.copyOf(clip.getHints()),
        clip.getLines().stream()
            .map(line ->
                new ClipLineRequest(line.getStartSeconds(), line.getEndSeconds(), line.getText()))
            .toList(),
        clip.isTimingReviewed());
  }
}
