package com.renzo.listenup.activity;

import com.renzo.listenup.common.security.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** La práctica que solo ve el navegador. La gramática y las tarjetas se apuntan solas. */
@RestController
public class ActivityController {

  private final ActivityService service;

  public ActivityController(ActivityService service) {
    this.service = service;
  }

  /** Un acierto en el juego de sonidos. */
  @PostMapping("/api/activity/sound")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void soundRight(@AuthenticationPrincipal Jwt token) {
    service.soundRight(CurrentUser.id(token));
  }
}
