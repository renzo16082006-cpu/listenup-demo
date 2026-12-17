package com.renzo.listenup.common.security;

import com.renzo.listenup.auth.AccessTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;

/**
 * Configuración de seguridad. Regla general: todo está cerrado salvo lo que se abre aquí de forma
 * explícita ("deny by default"). Así, si se añade un endpoint nuevo y se olvida protegerlo, queda
 * bloqueado en vez de expuesto.
 *
 * <p>Autenticación: cada petición lleva {@code Authorization: Bearer <access token>}. Spring
 * Security (resource server) comprueba la firma y la caducidad del JWT y saca de él el usuario y su
 * rol. No hay sesión en el servidor.
 *
 * <p>No se configura CORS: el navegador siempre habla con un único origen (nginx en Docker, el
 * proxy de Vite en desarrollo), así que cualquier petición desde otro origen se bloquea.
 */
@Configuration
@EnableConfigurationProperties(AdminProperties.class)
public class SecurityConfig {

  private static final String[] PUBLIC_PATHS = {
    "/api/health", "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**"
  };

  /** Catálogo que cualquiera puede leer (solo GET). */
  private static final String[] PUBLIC_READ_PATHS = {
    "/api/collections", "/api/clips", "/api/clips/**"
  };

  /** Corregir y revelar: abiertos a invitados, que solo pueden usarlos con los clips de demo. */
  private static final String[] PRACTICE_PATHS = {
    "/api/clips/*/check",
    "/api/clips/*/reveal",
    "/api/clips/*/lines/*/check",
    "/api/clips/*/lines/*/reveal",
    "/api/clips/*/lines/*/words/*/reveal"
  };

  /** Funciones que dependen del usuario: exigen haber iniciado sesión. */
  private static final String[] USER_PATHS = {
    "/api/progress/**",
    "/api/review/**",
    "/api/vocabulary/**",
    "/api/stats/**",
    "/api/exam/**",
    "/api/activity/**",
    "/api/mock-exams/**",
    "/api/mistakes/**",
    "/api/grammar/topics/practice/**"
  };

  @Bean
  PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      @Value("${app.rate-limit.auth-requests-per-minute}") int authLimit,
      @Value("${app.rate-limit.dictionary-requests-per-minute}") int dictionaryLimit,
      @Value("${app.rate-limit.guests-per-hour}") int guestLimit,
      @Value("${app.rate-limit.guests-per-hour-total}") int guestTotalLimit,
      @Value("${app.rate-limit.user-writes-per-minute}") int writesPerMinute,
      @Value("${app.rate-limit.user-writes-per-day}") int writesPerDay)
      throws Exception {
    return http
        // Sin sesiones ni cookies de sesión no hay nada que proteger con CSRF. La única cookie (el
        // refresh token) es SameSite=Strict, así que el navegador no la envía desde otras webs.
        .csrf(AbstractHttpConfigurer::disable)
        .sessionManagement(
            session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(requests ->
            requests
                .requestMatchers(PUBLIC_PATHS)
                .permitAll()
                .requestMatchers(HttpMethod.POST, "/api/auth/*")
                .permitAll()
                // Va antes que el catálogo público: "/api/clips/**" también la incluiría.
                .requestMatchers(HttpMethod.GET, "/api/clips/next")
                .authenticated()
                .requestMatchers(HttpMethod.GET, PUBLIC_READ_PATHS)
                .permitAll()
                .requestMatchers(HttpMethod.POST, PRACTICE_PATHS)
                .permitAll()
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/word-of-the-day",
                    "/api/daily-words",
                    "/api/dictionary/*",
                    "/api/dictionary/*/pronunciation",
                    "/api/dictionary/*/spanish")
                .permitAll()
                // Los temas de gramática son públicos. Corregir exige sesión, como la página: la
                // corrección trae la respuesta, y sin límite serviría para sacarlas todas.
                .requestMatchers(HttpMethod.GET, "/api/grammar/topics", "/api/grammar/topics/*")
                .permitAll()
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/grammar/topics/*/exercises/*/check",
                    "/api/grammar/topics/*/attempts")
                .authenticated()
                .requestMatchers(USER_PATHS)
                .authenticated()
                .requestMatchers("/api/admin/**")
                .hasRole("ADMIN")
                .anyRequest()
                .denyAll())
        .oauth2ResourceServer(
            server -> server.jwt(jwt -> jwt.jwtAuthenticationConverter(rolesFromToken())))
        .addFilterBefore(
            new RateLimitFilter("/api/auth/", authLimit), BearerTokenAuthenticationFilter.class)
        // Cada invitado es una fila nueva en la base de datos: pocas por IP y hora.
        .addFilterBefore(
            new RateLimitFilter(
                "/api/auth/guest",
                guestLimit,
                RateLimitFilter.ONE_HOUR,
                "Too many guest sessions from this network. Please try again in an hour."),
            BearerTokenAuthenticationFilter.class)
        // Tope para toda la demo: aunque alguien use muchas IPs, no puede crear invitados sin fin.
        .addFilterBefore(
            RateLimitFilter.global(
                "/api/auth/guest",
                guestTotalLimit,
                RateLimitFilter.ONE_HOUR,
                "The demo is busy right now. Please try again in an hour."),
            BearerTokenAuthenticationFilter.class)
        .addFilterBefore(
            new RateLimitFilter("/api/dictionary/", dictionaryLimit),
            BearerTokenAuthenticationFilter.class)
        // Después de leer el token: el límite de lo que se guarda va por usuario.
        .addFilterAfter(
            new UserWriteLimitFilter(writesPerMinute, writesPerDay),
            BearerTokenAuthenticationFilter.class)
        .build();
  }

  /** Convierte el claim {@code roles: ["ADMIN"]} en la autoridad {@code ROLE_ADMIN}. */
  private static JwtAuthenticationConverter rolesFromToken() {
    JwtGrantedAuthoritiesConverter authorities = new JwtGrantedAuthoritiesConverter();
    authorities.setAuthoritiesClaimName(AccessTokenService.ROLES_CLAIM);
    authorities.setAuthorityPrefix("ROLE_");
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(authorities);
    return converter;
  }
}
