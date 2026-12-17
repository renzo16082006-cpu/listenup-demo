package com.renzo.listenup.attempt;

import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.common.security.CurrentUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints que dependen del usuario: exigen sesión (ver SecurityConfig). */
@RestController
public class ProgressController {

  private final ProgressService service;

  public ProgressController(ProgressService service) {
    this.service = service;
  }

  @GetMapping("/api/progress/me")
  public ProgressResponse progress(@AuthenticationPrincipal Jwt token) {
    return service.progress(CurrentUser.id(token));
  }

  /** 204 sin cuerpo cuando el usuario ya ha superado todos los clips. */
  @GetMapping("/api/clips/next")
  public ResponseEntity<ClipResponse> next(
      @RequestParam(required = false) Long collection, @AuthenticationPrincipal Jwt token) {
    return service
        .nextClip(CurrentUser.id(token), collection)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.noContent().build());
  }
}
