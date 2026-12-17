package com.renzo.listenup.review;

import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.common.security.CurrentUser;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ReviewController {

  private final ReviewService service;

  public ReviewController(ReviewService service) {
    this.service = service;
  }

  /** Clips que el usuario tiene que repasar hoy (sin transcripción). */
  @GetMapping("/api/review/today")
  public List<ClipResponse> today(@AuthenticationPrincipal Jwt token) {
    return service.dueNow(CurrentUser.id(token));
  }
}
