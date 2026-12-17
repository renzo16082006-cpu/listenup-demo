package com.renzo.listenup.clip;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Fragmento de un vídeo de YouTube con la frase que el usuario tiene que escribir, o escena de voz
 * (sin vídeo: {@code youtubeVideoId} es null y el navegador lee las frases).
 */
@Entity
@Table(name = "clips")
public class Clip {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "collection_id")
  private ClipCollection collection;

  private String title;
  private String youtubeVideoId;
  private BigDecimal startSeconds;
  private BigDecimal endSeconds;
  private String transcript;

  @Enumerated(EnumType.STRING)
  private Level level;

  @Enumerated(EnumType.STRING)
  private Accent accent;

  private String sourceName;
  private String sourceUrl;

  @Column(name = "is_demo")
  private boolean demo;

  /** El ADMIN ya ha revisado de oído los tiempos de todas las líneas. */
  private boolean timingReviewed;

  private Instant createdAt;
  private Instant updatedAt;

  /** Palabras de ayuda, guardadas en la tabla clip_hints en el orden en que se muestran. */
  @ElementCollection
  @CollectionTable(name = "clip_hints", joinColumns = @JoinColumn(name = "clip_id"))
  @OrderColumn(name = "position")
  @Column(name = "word")
  private List<String> hints = new ArrayList<>();

  /** Frases de la escena con su segundo de inicio; vacía si el clip es una sola frase. */
  @ElementCollection
  @CollectionTable(name = "clip_lines", joinColumns = @JoinColumn(name = "clip_id"))
  @OrderColumn(name = "position")
  private List<ClipLine> lines = new ArrayList<>();

  /** Constructor vacío que necesita JPA. */
  protected Clip() {}

  public Clip(ClipCollection collection, String youtubeVideoId, ClipRequest request) {
    update(collection, youtubeVideoId, request);
  }

  public void update(ClipCollection collection, String youtubeVideoId, ClipRequest request) {
    this.collection = collection;
    this.youtubeVideoId = youtubeVideoId;
    this.title =
        request.title() == null || request.title().isBlank() ? null : request.title().trim();
    this.startSeconds = request.startSeconds();
    this.endSeconds = request.endSeconds();
    this.transcript = request.effectiveTranscript().trim();
    this.level = request.level();
    this.accent = request.accent();
    this.sourceName = request.sourceName().trim();
    this.sourceUrl = request.sourceUrl() == null ? "" : request.sourceUrl().trim();
    this.demo = request.demo();
    this.timingReviewed = request.timingReviewed();
    this.hints.clear();
    this.hints.addAll(request.hints().stream().map(String::trim).toList());
    this.lines.clear();
    if (request.lines() != null) {
      request.lines().stream()
          .map(line -> new ClipLine(line.startSeconds(), line.endSeconds(), line.text().trim()))
          .forEach(this.lines::add);
    }
  }

  @PrePersist
  void onCreate() {
    createdAt = Instant.now();
    updatedAt = createdAt;
  }

  @PreUpdate
  void onUpdate() {
    updatedAt = Instant.now();
  }

  public Long getId() {
    return id;
  }

  public ClipCollection getCollection() {
    return collection;
  }

  public String getYoutubeVideoId() {
    return youtubeVideoId;
  }

  public BigDecimal getStartSeconds() {
    return startSeconds;
  }

  public BigDecimal getEndSeconds() {
    return endSeconds;
  }

  public String getTitle() {
    return title;
  }

  public String getTranscript() {
    return transcript;
  }

  public Level getLevel() {
    return level;
  }

  public Accent getAccent() {
    return accent;
  }

  public String getSourceName() {
    return sourceName;
  }

  public String getSourceUrl() {
    return sourceUrl;
  }

  public boolean isTimingReviewed() {
    return timingReviewed;
  }

  public boolean isDemo() {
    return demo;
  }

  public List<String> getHints() {
    return hints;
  }

  /** Escena sin vídeo: la lee la voz del navegador. */
  public boolean isVoiceScene() {
    return youtubeVideoId == null;
  }

  public List<ClipLine> getLines() {
    return lines;
  }
}
