package com.renzo.listenup.auth;

import com.renzo.listenup.auth.AuthService.Session;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints de sesión. El refresh token solo viaja en una cookie {@code httpOnly} (JavaScript no
 * puede leerla, así que un ataque XSS no puede robarla), {@code SameSite=Strict} (el navegador no
 * la envía desde otras webs) y limitada a {@code /api/auth} (no viaja en el resto de peticiones).
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

  static final String REFRESH_COOKIE = "refresh_token";

  private final AuthService service;
  private final JwtProperties properties;

  public AuthController(AuthService service, JwtProperties properties) {
    this.service = service;
    this.properties = properties;
  }

  @PostMapping("/register")
  public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
    return withCookie(HttpStatus.CREATED, service.register(request));
  }

  /** Entra como invitado con un clic: cuenta temporal que se borra a las 24 horas. */
  @PostMapping("/guest")
  public ResponseEntity<AuthResponse> guest() {
    return withCookie(HttpStatus.CREATED, service.guest());
  }

  @PostMapping("/login")
  public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
    return withCookie(HttpStatus.OK, service.login(request));
  }

  @PostMapping("/refresh")
  public ResponseEntity<AuthResponse> refresh(
      @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
    return withCookie(HttpStatus.OK, service.refresh(refreshToken));
  }

  /** Público a propósito: basta con la cookie, aunque el access token ya haya caducado. */
  @PostMapping("/logout")
  public ResponseEntity<Void> logout(
      @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
    service.logout(refreshToken);
    return ResponseEntity.noContent()
        .header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO))
        .build();
  }

  private ResponseEntity<AuthResponse> withCookie(HttpStatus status, Session session) {
    return ResponseEntity.status(status)
        .header(
            HttpHeaders.SET_COOKIE, cookie(session.refreshToken(), properties.refreshTokenTtl()))
        .body(session.response());
  }

  private String cookie(String value, Duration maxAge) {
    return ResponseCookie.from(REFRESH_COOKIE, value)
        .httpOnly(true)
        .secure(properties.secureCookie())
        .sameSite("Strict")
        .path("/api/auth")
        .maxAge(maxAge)
        .build()
        .toString();
  }
}
