package com.renzo.listenup.auth;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/**
 * Firma (encoder) y validación (decoder) de los access tokens con HS256: la misma clave secreta
 * sirve para las dos cosas, porque solo este backend emite y lee sus tokens.
 */
@Configuration
@EnableConfigurationProperties(JwtProperties.class)
class JwtConfig {

  private static final int MIN_SECRET_BYTES = 32;

  @Bean
  SecretKey jwtSigningKey(JwtProperties properties) {
    byte[] secret = properties.secret().getBytes(StandardCharsets.UTF_8);
    // HS256 exige una clave de al menos 256 bits; mejor no arrancar que firmar con una débil.
    if (secret.length < MIN_SECRET_BYTES) {
      throw new IllegalStateException("JWT_SECRET must be at least 32 characters long");
    }
    return new SecretKeySpec(secret, "HmacSHA256");
  }

  @Bean
  JwtEncoder jwtEncoder(SecretKey key) {
    return new NimbusJwtEncoder(new ImmutableSecret<>(key));
  }

  @Bean
  JwtDecoder jwtDecoder(SecretKey key) {
    return NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
  }
}
