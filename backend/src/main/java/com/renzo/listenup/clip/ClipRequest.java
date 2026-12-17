package com.renzo.listenup.clip;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/**
 * Datos que envía el ADMIN para crear o editar un clip.
 *
 * <p>{@code lines} es opcional: las frases de la escena con su segundo de inicio (y de fin, si se
 * ha ajustado a mano). Si llegan, la transcripción del clip pasa a ser esas líneas unidas (el campo
 * {@code transcript} se ignora). {@code title} también es opcional ("Clip 12" si no hay).
 *
 * <p>Sin {@code youtubeUrl} el clip es una escena de voz: el navegador lee cada línea en voz alta y
 * los segundos solo ordenan las frases. Entonces {@code sourceUrl} también puede ir vacío.
 */
public record ClipRequest(
    @NotNull Long collectionId,
    String youtubeUrl,
    @NotNull @DecimalMin("0") BigDecimal startSeconds,
    @NotNull BigDecimal endSeconds,
    @NotBlank @Size(max = 300) String transcript,
    @NotNull Level level,
    @NotNull Accent accent,
    @NotBlank @Size(max = 100) String sourceName,
    @Size(max = 500)
        @Pattern(regexp = "(https?://\\S+)?", message = "must be a web address (http or https)")
        String sourceUrl,
    boolean demo,
    @NotNull @Size(max = 10) List<@NotBlank @Size(max = 50) String> hints,
    @Valid @Size(max = 20) List<ClipLineRequest> lines,
    boolean timingReviewed,
    @Size(max = 120) String title) {

  private static final int MAX_TRANSCRIPT = 300;

  private static final BigDecimal MIN_DURATION = BigDecimal.ONE;
  private static final BigDecimal MAX_DURATION = BigDecimal.valueOf(20);

  /** Regla que depende de dos campos a la vez, por eso no puede ir en una anotación de campo. */
  @JsonIgnore
  @AssertTrue(message = "the clip must last between 1 and 20 seconds")
  public boolean isDurationValid() {
    if (startSeconds == null || endSeconds == null) {
      return true;
    }
    BigDecimal duration = endSeconds.subtract(startSeconds);
    return duration.compareTo(MIN_DURATION) >= 0 && duration.compareTo(MAX_DURATION) <= 0;
  }

  /**
   * La primera línea empieza con el clip, cada una después de la anterior y todas antes del final;
   * unidas no pueden pasar del límite de la transcripción. Si una línea trae fin propio, va después
   * de su inicio y no pasa del final del clip (puede pisar un poco la línea siguiente: los inicios
   * vienen redondeados hacia abajo).
   */
  @JsonIgnore
  @AssertTrue(message = "lines must start with the clip, go in order and end before the clip ends")
  public boolean isLinesValid() {
    if (lines == null || lines.isEmpty() || startSeconds == null || endSeconds == null) {
      return true;
    }
    if (lines.stream().anyMatch(line -> line.startSeconds() == null || line.text() == null)) {
      return true; // Ya lo marcan las anotaciones de ClipLineRequest.
    }
    if (lines.getFirst().startSeconds().compareTo(startSeconds) != 0) {
      return false;
    }
    for (ClipLineRequest line : lines) {
      BigDecimal end = line.endSeconds();
      if (end != null
          && (end.compareTo(line.startSeconds()) <= 0 || end.compareTo(endSeconds) > 0)) {
        return false;
      }
    }
    for (int i = 1; i < lines.size(); i++) {
      if (lines.get(i).startSeconds().compareTo(lines.get(i - 1).startSeconds()) <= 0) {
        return false;
      }
    }
    return lines.getLast().startSeconds().compareTo(endSeconds) < 0
        && joinedLines().length() <= MAX_TRANSCRIPT;
  }

  /** Transcripción real del clip: las líneas unidas si las hay; si no, {@code transcript}. */
  @JsonIgnore
  public String effectiveTranscript() {
    return lines == null || lines.isEmpty() ? transcript : joinedLines();
  }

  private String joinedLines() {
    return String.join(" ", lines.stream().map(line -> line.text().trim()).toList());
  }

  /** Un clip con vídeo tiene que decir de dónde sale; una escena de voz no lo necesita. */
  @JsonIgnore
  @AssertTrue(message = "a clip with a video needs a source link")
  public boolean isSourceUrlValid() {
    return isVoiceScene() || (sourceUrl != null && !sourceUrl.isBlank());
  }

  /** Sin vídeo de YouTube: la escena la lee la voz del navegador. */
  @JsonIgnore
  public boolean isVoiceScene() {
    return youtubeUrl == null || youtubeUrl.isBlank();
  }

  @JsonIgnore
  @AssertTrue(message = "must be a YouTube video link or a video id")
  public boolean isYoutubeUrlValid() {
    return youtubeUrl == null
        || youtubeUrl.isBlank()
        || YouTubeUrlParser.videoId(youtubeUrl).isPresent();
  }
}
