package com.renzo.listenup.vocabulary;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Palabra que se quiere guardar.
 *
 * @param word una palabra o una expresión corta de hasta 4 palabras separadas por un espacio
 *     ("don't", "well-known", "run out of"): letras, apóstrofos y guiones; una frase entera no
 * @param translation traducción al español que escribe el usuario
 * @param exampleSentence frase de ejemplo, normalmente la del clip (opcional)
 * @param clipId clip donde apareció la palabra (opcional)
 */
public record VocabularyRequest(
    @NotBlank @Size(max = 50) @Pattern(regexp = "\\s*[\\p{L}'’-]+( [\\p{L}'’-]+){0,3}\\s*")
        String word,
    @NotBlank @Size(max = 100) String translation,
    @Size(max = 300) String exampleSentence,
    Long clipId) {}
