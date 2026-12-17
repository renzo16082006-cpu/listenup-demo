package com.renzo.listenup.auth;

import com.renzo.listenup.common.error.ConflictException;
import com.renzo.listenup.common.error.SignInRequiredException;
import com.renzo.listenup.user.Role;
import com.renzo.listenup.user.User;
import com.renzo.listenup.user.UserRepository;
import com.renzo.listenup.user.UserResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Registro, login y renovación de sesión.
 *
 * <p>Una sesión son dos tokens: el <b>access token</b> (JWT de 15 min que el frontend guarda en
 * memoria y envía en cada petición) y el <b>refresh token</b> (valor aleatorio de 7 días que viaja
 * en una cookie httpOnly y solo sirve para pedir un access token nuevo). Cada refresh token se usa
 * una sola vez: al renovarlo se borra y se emite otro (rotación), y el logout lo borra de verdad.
 *
 * <p>Los invitados usan exactamente las mismas sesiones: solo cambia cómo se crea el usuario.
 */
@Service
@Transactional
public class AuthService {

  /** Límite de BCrypt. La validación cuenta caracteres; aquí se cuentan bytes. */
  private static final int MAX_PASSWORD_BYTES = 72;

  private static final String WRONG_CREDENTIALS = "Wrong email or password";
  private static final String SESSION_EXPIRED = "Your session has expired. Please sign in again";

  private final UserRepository users;
  private final RefreshTokenRepository refreshTokens;
  private final AccessTokenService accessTokens;
  private final PasswordEncoder encoder;
  private final JwtProperties properties;
  private final boolean registrationEnabled;
  private final SecureRandom random = new SecureRandom();

  public AuthService(
      UserRepository users,
      RefreshTokenRepository refreshTokens,
      AccessTokenService accessTokens,
      PasswordEncoder encoder,
      JwtProperties properties,
      @Value("${app.registration-enabled:true}") boolean registrationEnabled) {
    this.users = users;
    this.refreshTokens = refreshTokens;
    this.accessTokens = accessTokens;
    this.encoder = encoder;
    this.properties = properties;
    this.registrationEnabled = registrationEnabled;
  }

  /** Sesión recién creada: la respuesta para el frontend y el refresh token para la cookie. */
  public record Session(AuthResponse response, String refreshToken) {}

  public Session register(RegisterRequest request) {
    if (!registrationEnabled) {
      throw new ResponseStatusException(
          HttpStatus.FORBIDDEN, "Sign-ups are closed. Ask the owner for an invitation");
    }
    String email = User.normalizeEmail(request.email());
    if (users.existsByEmail(email)) {
      throw new ConflictException("An account with this email already exists");
    }
    if (!fitsBcrypt(request.password())) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The password is too long");
    }
    User user =
        users.save(
            new User(
                email,
                encoder.encode(request.password()),
                request.displayName().trim(),
                Role.USER));
    return startSession(user);
  }

  /**
   * Crea un invitado nuevo (rol USER, nunca ADMIN) y le abre sesión. Su contraseña es un valor al
   * azar que se cifra y se olvida: nadie puede entrar en esa cuenta con el formulario de login.
   */
  public Session guest() {
    byte[] secret = new byte[32];
    random.nextBytes(secret);
    String unusablePassword = Base64.getUrlEncoder().withoutPadding().encodeToString(secret);
    return startSession(users.save(User.guest(encoder.encode(unusablePassword))));
  }

  public Session login(LoginRequest request) {
    User user =
        users
            .findByEmail(User.normalizeEmail(request.email()))
            .filter(found -> fitsBcrypt(request.password()))
            .filter(found -> encoder.matches(request.password(), found.getPasswordHash()))
            .orElseThrow(() -> new SignInRequiredException(WRONG_CREDENTIALS));
    return startSession(user);
  }

  /** Cambia un refresh token válido por una sesión nueva. El token usado deja de valer. */
  public Session refresh(String refreshToken) {
    if (refreshToken == null) {
      throw new SignInRequiredException(SESSION_EXPIRED);
    }
    RefreshToken stored =
        refreshTokens
            .findByTokenHash(hash(refreshToken))
            .filter(token -> !token.isExpired(Instant.now()))
            .orElseThrow(() -> new SignInRequiredException(SESSION_EXPIRED));
    refreshTokens.delete(stored);
    return startSession(stored.getUser());
  }

  public void logout(String refreshToken) {
    if (refreshToken != null) {
      refreshTokens.deleteByTokenHash(hash(refreshToken));
    }
  }

  private Session startSession(User user) {
    Instant now = Instant.now();
    refreshTokens.deleteExpired(user.getId(), now);

    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    refreshTokens.save(
        new RefreshToken(user, hash(refreshToken), now.plus(properties.refreshTokenTtl())));

    AuthResponse response = new AuthResponse(accessTokens.issue(user), UserResponse.from(user));
    return new Session(response, refreshToken);
  }

  private static boolean fitsBcrypt(String password) {
    return password.getBytes(StandardCharsets.UTF_8).length <= MAX_PASSWORD_BYTES;
  }

  /**
   * SHA-256 basta (no hace falta BCrypt): el token ya es aleatorio y largo, así que no se puede
   * adivinar probando contraseñas típicas.
   */
  private static String hash(String token) {
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException exception) {
      throw new IllegalStateException("SHA-256 is always available in the JDK", exception);
    }
  }
}
