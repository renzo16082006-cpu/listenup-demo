package com.renzo.listenup.attempt;

import com.renzo.listenup.common.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Corrección de dictados. Son endpoints abiertos: Spring rellena {@code token} solo si la petición
 * trae un access token válido, y con eso se distingue a un invitado de un usuario.
 */
@RestController
@RequestMapping("/api/clips/{clipId}")
public class AttemptController {

  private final AttemptService service;

  public AttemptController(AttemptService service) {
    this.service = service;
  }

  @PostMapping("/check")
  public CheckResponse check(
      @PathVariable long clipId,
      @Valid @RequestBody CheckRequest request,
      @AuthenticationPrincipal Jwt token) {
    return service.check(clipId, request, CurrentUser.idOrNull(token));
  }

  /** Corrige una sola línea de la escena. No guarda nada: el intento se guarda al final. */
  @PostMapping("/lines/{line}/check")
  public CheckResponse checkLine(
      @PathVariable long clipId,
      @PathVariable int line,
      @Valid @RequestBody LineCheckRequest request,
      @AuthenticationPrincipal Jwt token) {
    return service.checkLine(clipId, line, request, CurrentUser.idOrNull(token));
  }

  /** Devuelve la frase de una sola línea ("Show answer" de una parte). No guarda nada. */
  @PostMapping("/lines/{line}/reveal")
  public RevealResponse revealLine(
      @PathVariable long clipId, @PathVariable int line, @AuthenticationPrincipal Jwt token) {
    return service.revealLine(clipId, line, CurrentUser.idOrNull(token));
  }

  /** Una sola palabra de una línea (la ayuda que elige el usuario). No guarda nada. */
  @PostMapping("/lines/{line}/words/{word}/reveal")
  public WordResponse revealWord(
      @PathVariable long clipId,
      @PathVariable int line,
      @PathVariable int word,
      @AuthenticationPrincipal Jwt token) {
    return new WordResponse(service.revealWord(clipId, line, word, CurrentUser.idOrNull(token)));
  }

  /**
   * @param word la palabra sin la puntuación de alrededor ("secret" en "secret.")
   */
  public record WordResponse(String word) {}

  @PostMapping("/reveal")
  public RevealResponse reveal(@PathVariable long clipId, @AuthenticationPrincipal Jwt token) {
    return service.reveal(clipId, CurrentUser.idOrNull(token));
  }
}
