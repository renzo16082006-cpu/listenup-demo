package com.renzo.listenup.checker;

/**
 * Una posición de la corrección.
 *
 * @param expected palabra de la frase correcta; {@code null} si el estado es {@code EXTRA}
 * @param actual palabra que escribió el usuario; {@code null} si el estado es {@code MISSING}
 * @param status resultado de comparar ambas
 */
public record CheckedToken(String expected, String actual, TokenStatus status) {}
