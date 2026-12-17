package com.renzo.listenup.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * BCrypt solo admite contraseñas de hasta 72 bytes: de ahí el máximo.
 *
 * @param displayName solo letras (con tildes), números, espacios y {@code . ' - _}: React ya escapa
 *     el texto, pero así un nombre con HTML no llega ni a guardarse
 */
public record RegisterRequest(
    // @Email deja pasar "ana@gmail" (sin dominio): se exige también un punto tras la arroba.
    @NotBlank @Email(regexp = ".+@[^@]+\\.[^@]+") @Size(max = 254) String email,
    @NotBlank @Size(min = 8, max = 72) String password,
    @NotBlank
        @Size(max = 50)
        @Pattern(
            regexp = "[\\p{L}\\p{N} .'_-]+",
            message = "Use only letters, numbers, spaces and . ' - _")
        String displayName) {}
