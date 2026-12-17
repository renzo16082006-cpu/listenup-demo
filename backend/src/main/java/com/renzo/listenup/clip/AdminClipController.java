package com.renzo.listenup.clip;

import com.renzo.listenup.common.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Gestión de clips. Todo lo que cuelga de /api/admin exige el rol ADMIN (ver SecurityConfig). */
@RestController
@RequestMapping("/api/admin/clips")
public class AdminClipController {

  private final ClipService service;

  public AdminClipController(ClipService service) {
    this.service = service;
  }

  @GetMapping
  public PageResponse<AdminClipResponse> list(
      @RequestParam(defaultValue = "0") @Min(0) int page,
      @RequestParam(required = false) Boolean timingReviewed) {
    return service.adminList(page, timingReviewed);
  }

  @GetMapping("/{id}")
  public AdminClipResponse get(@PathVariable long id) {
    return service.adminGet(id);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public AdminClipResponse create(@Valid @RequestBody ClipRequest request) {
    return service.create(request);
  }

  @PutMapping("/{id}")
  public AdminClipResponse update(@PathVariable long id, @Valid @RequestBody ClipRequest request) {
    return service.update(id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable long id) {
    service.delete(id);
  }
}
