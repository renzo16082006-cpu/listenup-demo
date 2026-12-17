package com.renzo.listenup.checker;

import java.util.List;

/**
 * Resultado completo de corregir una respuesta.
 *
 * @param tokens corrección palabra a palabra, en el orden de la frase
 * @param accuracy precisión entre 0 y 1
 * @param passed {@code true} si la precisión alcanza el mínimo para superar el clip
 * @param boxes estado de cada casilla, en orden, si se corrigió casilla a casilla; si no, {@code
 *     null}
 */
public record CheckResult(
    List<CheckedToken> tokens, double accuracy, boolean passed, List<TokenStatus> boxes) {}
