package com.renzo.listenup.attempt;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.renzo.listenup.checker.CheckResult;
import com.renzo.listenup.checker.TokenStatus;
import java.util.List;

/**
 * Corrección que recibe el frontend.
 *
 * <p><b>Regla anti-trampas:</b> mientras se está haciendo, la respuesta solo contiene lo que
 * escribió el usuario. Las palabras correctas ({@code expected}) y la frase completa ({@code
 * transcript}) solo se incluyen con la solución a la vista: una parte superada o la escena ya
 * terminada (si no se superó, el servidor la cuenta como "Show answer" de cada parte). Una palabra
 * que falta se envía sin texto y el frontend pinta un hueco. {@code boxes} (el estado de cada
 * casilla) nunca dice qué palabra iba.
 *
 * <p>{@code xp} son los puntos ganados; solo aparece si el usuario ha iniciado sesión.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckResponse(
    List<Token> tokens,
    double accuracy,
    boolean passed,
    String transcript,
    Integer xp,
    List<TokenStatus> boxes) {

  /**
   * @param text palabra que escribió el usuario; ausente si el estado es {@code MISSING}
   * @param expected palabra correcta; solo presente si el clip está superado
   */
  @JsonInclude(JsonInclude.Include.NON_NULL)
  public record Token(String text, String expected, TokenStatus status) {}

  static CheckResponse from(
      CheckResult result, String transcript, Integer xp, boolean showSolution) {
    List<Token> tokens =
        result.tokens().stream()
            .map(token ->
                new Token(token.actual(), showSolution ? token.expected() : null, token.status()))
            .toList();
    return new CheckResponse(
        tokens,
        result.accuracy(),
        result.passed(),
        showSolution ? transcript : null,
        xp,
        result.boxes());
  }
}
