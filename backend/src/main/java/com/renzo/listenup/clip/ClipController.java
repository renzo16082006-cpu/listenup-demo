package com.renzo.listenup.clip;

import com.renzo.listenup.common.PageResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Catálogo público de clips. Ninguna de estas respuestas incluye la transcripción. */
@RestController
@RequestMapping("/api/clips")
public class ClipController {

  private final ClipService service;

  public ClipController(ClipService service) {
    this.service = service;
  }

  /** {@code size}: escenas por página (el catálogo pide muchas para agrupar las de cada vídeo). */
  @GetMapping
  public PageResponse<ClipResponse> search(
      @RequestParam(required = false) Long collection,
      @RequestParam(required = false) Level level,
      @RequestParam(required = false) Accent accent,
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(defaultValue = "" + ClipService.PAGE_SIZE)
          @Min(1)
          @Max(ClipService.MAX_PAGE_SIZE)
          int size) {
    return service.search(collection, level, accent, page, size);
  }

  @GetMapping("/demo")
  public List<ClipResponse> demo() {
    return service.demo();
  }

  @GetMapping("/{id}")
  public ClipResponse get(@PathVariable long id) {
    return service.get(id);
  }
}
