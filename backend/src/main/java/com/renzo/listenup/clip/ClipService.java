package com.renzo.listenup.clip;

import com.renzo.listenup.common.PageResponse;
import com.renzo.listenup.common.error.NotFoundException;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Lógica de clips. Las entidades se convierten a DTO aquí dentro, con la transacción todavía
 * abierta, porque la colección y las pistas se cargan de forma perezosa (lazy).
 */
@Service
@Transactional(readOnly = true)
public class ClipService {

  static final int PAGE_SIZE = 20;
  static final int MAX_PAGE_SIZE = 100;

  private final ClipRepository clips;
  private final ClipCollectionRepository collections;

  public ClipService(ClipRepository clips, ClipCollectionRepository collections) {
    this.clips = clips;
    this.collections = collections;
  }

  public PageResponse<ClipResponse> search(
      Long collectionId, Level level, Accent accent, int page, int size) {
    return PageResponse.from(
        clips.findAll(
            ClipRepository.matching(collectionId, level, accent),
            PageRequest.of(page, size, Sort.by("id"))),
        ClipResponse::from);
  }

  public ClipResponse get(long id) {
    return ClipResponse.from(find(id));
  }

  public List<ClipResponse> demo() {
    return clips.findTop3ByDemoTrueOrderByIdAsc().stream().map(ClipResponse::from).toList();
  }

  /** Clips al azar (para el modo examen). Si hay menos de {@code count}, devuelve todos. */
  public List<ClipResponse> random(int count) {
    return clips.findRandom(count).stream().map(ClipResponse::from).toList();
  }

  /** {@code timingReviewed} {@code null} = todos; si no, solo los revisados o los pendientes. */
  public PageResponse<AdminClipResponse> adminList(int page, Boolean timingReviewed) {
    return PageResponse.from(
        timingReviewed == null
            ? clips.findAll(pageOf(page))
            : clips.findByTimingReviewed(timingReviewed, pageOf(page)),
        AdminClipResponse::from);
  }

  public AdminClipResponse adminGet(long id) {
    return AdminClipResponse.from(find(id));
  }

  @Transactional
  public AdminClipResponse create(ClipRequest request) {
    Clip clip = new Clip(findCollection(request.collectionId()), videoId(request), request);
    return AdminClipResponse.from(clips.save(clip));
  }

  @Transactional
  public AdminClipResponse update(long id, ClipRequest request) {
    Clip clip = find(id);
    clip.update(findCollection(request.collectionId()), videoId(request), request);
    return AdminClipResponse.from(clip);
  }

  @Transactional
  public void delete(long id) {
    clips.delete(find(id));
  }

  private Clip find(long id) {
    return clips.findById(id).orElseThrow(() -> new NotFoundException("Clip not found"));
  }

  private ClipCollection findCollection(long id) {
    return collections
        .findById(id)
        .orElseThrow(() -> new NotFoundException("Collection not found"));
  }

  /**
   * La validación de {@link ClipRequest} ya ha comprobado que la URL es de YouTube. Sin URL, el
   * clip es una escena de voz (la lee el navegador) y no tiene vídeo.
   */
  private String videoId(ClipRequest request) {
    if (request.youtubeUrl() == null || request.youtubeUrl().isBlank()) {
      return null;
    }
    return YouTubeUrlParser.videoId(request.youtubeUrl()).orElseThrow();
  }

  private Pageable pageOf(int page) {
    return PageRequest.of(page, PAGE_SIZE, Sort.by("id"));
  }
}
