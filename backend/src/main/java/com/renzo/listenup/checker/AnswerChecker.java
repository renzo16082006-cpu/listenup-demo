package com.renzo.listenup.checker;

import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Corrige la respuesta de un dictado: normaliza los dos textos, alinea sus palabras y calcula la
 * precisión. Es lógica pura: no usa base de datos ni IA, así que se prueba con tests unitarios.
 */
@Component
public class AnswerChecker {

  /** Precisión mínima para dar un clip por superado. */
  static final double PASS_THRESHOLD = 0.9;

  private final TextNormalizer normalizer = new TextNormalizer();
  private final WordAligner aligner = new WordAligner();

  /**
   * @param transcript frase correcta del clip
   * @param answer lo que escribió el usuario; puede ser {@code null} o estar vacío
   * @throws IllegalArgumentException si la frase correcta no contiene ninguna palabra
   */
  public CheckResult check(String transcript, String answer) {
    List<List<String>> expectedVariants = normalizer.variants(transcript);
    if (expectedVariants.get(0).isEmpty()) {
      throw new IllegalArgumentException("The transcript has no words");
    }
    // Con contracciones ambiguas ("he's") hay varias lecturas posibles: nos quedamos con la
    // combinación que más favorece al usuario.
    CheckResult best = null;
    for (List<String> expected : expectedVariants) {
      for (List<String> actual : normalizer.variants(answer)) {
        CheckResult candidate = score(aligner.align(expected, actual), expected.size());
        if (best == null || candidate.accuracy() > best.accuracy()) {
          best = candidate;
        }
      }
    }
    return best;
  }

  /**
   * Corrige casilla a casilla: en la pantalla hay un hueco por palabra, así que cada respuesta se
   * compara con la palabra de su hueco (con las mismas reglas: contracciones, números, erratas).
   * Así una palabra bien puesta nunca se empareja con otro hueco, y una casilla vacía es una
   * palabra que falta.
   *
   * @param words palabras de la frase tal como se ven en los huecos ("You're", "couch,")
   * @param answers lo escrito en cada hueco, en el mismo orden; vacío si no se escribió nada
   * @throws IllegalArgumentException si no hay una respuesta por hueco o la frase no tiene palabras
   */
  public CheckResult checkWords(List<String> words, List<String> answers) {
    if (words.size() != answers.size()) {
      throw new IllegalArgumentException("Send one answer for each word");
    }
    List<CheckedToken> tokens = new ArrayList<>();
    List<TokenStatus> boxes = new ArrayList<>();
    for (int i = 0; i < words.size(); i++) {
      // Un hueco que es solo puntuación ("-") no tiene palabra que corregir.
      if (normalizer.variants(words.get(i)).get(0).isEmpty()) {
        boxes.add(TokenStatus.CORRECT);
        continue;
      }
      List<CheckedToken> boxTokens = check(words.get(i), answers.get(i)).tokens();
      tokens.addAll(boxTokens);
      boxes.add(boxStatus(boxTokens));
    }
    long expectedWords = tokens.stream().filter(token -> token.expected() != null).count();
    if (expectedWords == 0) {
      throw new IllegalArgumentException("The transcript has no words");
    }
    CheckResult result = score(tokens, (int) expectedWords);
    return new CheckResult(result.tokens(), result.accuracy(), result.passed(), boxes);
  }

  /**
   * Estado de una casilla entera ("you're" son dos palabras): vacía, bien, casi bien (alguna errata
   * y nada más) o mal (alguna palabra equivocada, que falta o que sobra).
   */
  private static TokenStatus boxStatus(List<CheckedToken> tokens) {
    if (tokens.stream().allMatch(token -> token.status() == TokenStatus.MISSING)) {
      return TokenStatus.MISSING;
    }
    if (tokens.stream().allMatch(token -> token.status() == TokenStatus.CORRECT)) {
      return TokenStatus.CORRECT;
    }
    boolean onlyTypos =
        tokens.stream()
            .allMatch(token ->
                token.status() == TokenStatus.CORRECT || token.status() == TokenStatus.MISSPELLED);
    return onlyTypos ? TokenStatus.MISSPELLED : TokenStatus.WRONG;
  }

  /** Precisión = palabras correctas / palabras esperadas; una casi correcta cuenta la mitad. */
  private CheckResult score(List<CheckedToken> tokens, int expectedWords) {
    long correct = count(tokens, TokenStatus.CORRECT);
    long misspelled = count(tokens, TokenStatus.MISSPELLED);
    double accuracy = (correct + misspelled / 2.0) / expectedWords;
    return new CheckResult(tokens, accuracy, accuracy >= PASS_THRESHOLD, null);
  }

  private long count(List<CheckedToken> tokens, TokenStatus status) {
    return tokens.stream().filter(token -> token.status() == status).count();
  }
}
