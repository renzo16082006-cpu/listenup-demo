package com.renzo.listenup.attempt;

import com.renzo.listenup.checker.AnswerChecker;
import com.renzo.listenup.checker.CheckResult;
import com.renzo.listenup.checker.CheckedToken;
import com.renzo.listenup.checker.TokenStatus;
import com.renzo.listenup.clip.Clip;
import com.renzo.listenup.clip.ClipLine;
import com.renzo.listenup.clip.ClipRepository;
import com.renzo.listenup.clip.ClipResponse;
import com.renzo.listenup.common.error.NotFoundException;
import com.renzo.listenup.common.error.SignInRequiredException;
import com.renzo.listenup.mistake.Mistake.Source;
import com.renzo.listenup.mistake.MistakeService;
import com.renzo.listenup.review.ReviewService;
import com.renzo.listenup.user.User;
import com.renzo.listenup.user.UserRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Corrige dictados y revela respuestas. Es el único sitio por el que sale una transcripción.
 *
 * <p>{@code userId} es {@code null} para un invitado: se corrige igual, pero no se guarda nada. Con
 * sesión, cada intento suma XP y alimenta el repaso espaciado.
 */
@Service
@Transactional
public class AttemptService {

  /** Ver la respuesta de una parte cuenta como este número de pistas extra (resta XP). */
  static final int REVEAL_COST_IN_HINTS = 3;

  /**
   * Parte de la escena que puede salir de "Help with word" y seguir contando como superada. Con
   * ayuda en casi todas las palabras se acierta todo sin haber entendido nada.
   */
  static final double MAX_HELPED_SHARE = 0.25;

  private final ClipRepository clips;
  private final UserRepository users;
  private final AttemptRepository attempts;
  private final AnswerChecker checker;
  private final ReviewService review;
  private final LineRevealRepository lineReveals;
  private final WordRevealRepository wordReveals;
  private final MistakeService mistakes;

  public AttemptService(
      ClipRepository clips,
      UserRepository users,
      AttemptRepository attempts,
      AnswerChecker checker,
      ReviewService review,
      LineRevealRepository lineReveals,
      WordRevealRepository wordReveals,
      MistakeService mistakes) {
    this.clips = clips;
    this.users = users;
    this.attempts = attempts;
    this.checker = checker;
    this.review = review;
    this.lineReveals = lineReveals;
    this.wordReveals = wordReveals;
    this.mistakes = mistakes;
  }

  /**
   * Corrige la escena entera y guarda el intento. Ya terminada, la respuesta trae la frase aunque
   * no se haya superado (para ver lo que se decía); en ese caso cuenta como "Show answer" de cada
   * parte, así que repetirla sabiéndola da menos XP.
   */
  public CheckResponse check(long clipId, CheckRequest request, UUID userId) {
    Clip clip = findAccessibleClip(clipId, userId);
    CheckResult result =
        correct(clip.getTranscript(), lineTexts(clip), request.answer(), request.words());
    if (userId == null) {
      return CheckResponse.from(result, clip.getTranscript(), null, true);
    }
    User user = users.getReferenceById(userId);
    // Las partes y palabras reveladas las cuenta el servidor: ni recargar la página ni pedirlas
    // directamente a la API hace que no cuenten.
    List<Integer> revealed = lineReveals.findLines(userId, clipId);
    int revealedLines = lineReveals.deleteByUserIdAndClipId(userId, clipId);
    int helpedWords =
        Math.max(request.hintsUsed(), wordReveals.deleteByUserIdAndClipId(userId, clipId));
    int hintsUsed = helpedWords + REVEAL_COST_IN_HINTS * revealedLines;
    if (result.passed() && helpedWords > MAX_HELPED_SHARE * wordCount(clip)) {
      result = new CheckResult(result.tokens(), result.accuracy(), false, result.boxes());
    }
    int xp = XpCalculator.xpFor(result.accuracy(), result.passed(), hintsUsed, request.replays());
    attempts.save(
        Attempt.checked(
            user,
            clip,
            request,
            hintsUsed,
            result,
            xp,
            missedWords(clip, request, result, revealed)));
    review.record(user, clip, result.passed());
    logMistakes(userId, clip, result);
    if (!result.passed()) {
      for (int line = 0; line < lineTexts(clip).size(); line++) {
        lineReveals.save(new LineReveal(user, clip, line));
      }
    }
    return CheckResponse.from(result, clip.getTranscript(), xp, true);
  }

  /**
   * Las palabras mal escritas de la escena van a la tabla de fallos (una fila por palabra de la
   * escena), con la frase donde salen: así se ve si siempre se confunde, por ejemplo, make y makes.
   */
  private void logMistakes(UUID userId, Clip clip, CheckResult result) {
    List<String> lines = lineTexts(clip);
    for (CheckedToken token : result.tokens()) {
      boolean wrongWord =
          token.expected() != null
              && token.actual() != null
              && (token.status() == TokenStatus.WRONG || token.status() == TokenStatus.MISSPELLED);
      if (!wrongWord) {
        continue;
      }
      String word = token.expected().toLowerCase(Locale.ROOT);
      String line =
          lines.stream()
              .filter(text -> text.toLowerCase(Locale.ROOT).contains(word))
              .findFirst()
              .orElse(clip.getTitle());
      mistakes.wrong(
          userId,
          Source.DICTATION,
          String.valueOf(clip.getId()),
          clip.getTitle(),
          word.length() > 80 ? word.substring(0, 80) : word,
          line,
          token.actual(),
          token.expected());
    }
  }

  /**
   * Corrige una línea de la escena con las mismas reglas anti-trampas que el clip entero: la frase
   * correcta solo vuelve si la línea está superada.
   */
  @Transactional(readOnly = true)
  public CheckResponse checkLine(long clipId, int line, LineCheckRequest request, UUID userId) {
    Clip clip = findAccessibleClip(clipId, userId);
    String text = lineText(clip, line);
    CheckResult result = correct(text, List.of(text), request.answer(), request.words());
    return CheckResponse.from(result, text, null, result.passed());
  }

  /**
   * Con las casillas, cada una contra la palabra de su hueco; sin ellas (un cliente que solo manda
   * texto), alineando el texto libre.
   */
  private CheckResult correct(
      String transcript, List<String> lineTexts, String answer, List<String> words) {
    if (words == null) {
      return checker.check(transcript, answer);
    }
    List<String> expected =
        lineTexts.stream().flatMap(text -> ClipResponse.wordsOf(text).stream()).toList();
    if (expected.size() != words.size()) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "Send one answer for each of the " + expected.size() + " words");
    }
    return checker.checkWords(expected, words);
  }

  /**
   * Palabras falladas, para "Words you miss most". En las partes vistas con "Show answer" solo
   * cuentan las que se escribieron mal: las que se dejaron en blanco no se intentaron.
   */
  private List<String> missedWords(
      Clip clip, CheckRequest request, CheckResult result, List<Integer> revealedLines) {
    if (request.words() == null || revealedLines.isEmpty()) {
      return missed(result.tokens(), false);
    }
    List<String> missedWords = new ArrayList<>();
    List<String> texts = lineTexts(clip);
    int start = 0;
    for (int line = 0; line < texts.size(); line++) {
      List<String> expected = ClipResponse.wordsOf(texts.get(line));
      List<String> typed = request.words().subList(start, start + expected.size());
      start += expected.size();
      missedWords.addAll(
          missed(checker.checkWords(expected, typed).tokens(), revealedLines.contains(line)));
    }
    return missedWords;
  }

  private static List<String> missed(List<CheckedToken> tokens, boolean blanksDoNotCount) {
    return tokens.stream()
        .filter(token -> token.status() != TokenStatus.CORRECT && token.expected() != null)
        .filter(token -> !(blanksDoNotCount && token.status() == TokenStatus.MISSING))
        .map(CheckedToken::expected)
        .toList();
  }

  private static int wordCount(Clip clip) {
    return lineTexts(clip).stream().mapToInt(text -> ClipResponse.wordsOf(text).size()).sum();
  }

  /** Las líneas de la escena; un clip sin líneas guardadas es una sola con toda la frase. */
  private static List<String> lineTexts(Clip clip) {
    return clip.getLines().isEmpty()
        ? List.of(clip.getTranscript())
        : clip.getLines().stream().map(ClipLine::getText).toList();
  }

  /**
   * Frase de una línea. No guarda intento, pero sí que se ha visto: al corregir la escena cuenta
   * como {@value #REVEAL_COST_IN_HINTS} pistas extra.
   */
  public RevealResponse revealLine(long clipId, int line, UUID userId) {
    Clip clip = findAccessibleClip(clipId, userId);
    String text = lineText(clip, line);
    if (userId != null && !lineReveals.existsByUserIdAndClipIdAndLine(userId, clipId, line)) {
      lineReveals.save(new LineReveal(users.getReferenceById(userId), clip, line));
    }
    return new RevealResponse(text);
  }

  /**
   * Una palabra de una línea, tal como va en su casilla: sin la puntuación de alrededor, pero con
   * la de dentro ("I'm", "shut-eye"). Cuenta como una pista al corregir la escena.
   */
  public String revealWord(long clipId, int line, int word, UUID userId) {
    Clip clip = findAccessibleClip(clipId, userId);
    List<String> words = ClipResponse.wordsOf(lineText(clip, line));
    if (word < 0 || word >= words.size()) {
      throw new NotFoundException("Word not found");
    }
    if (userId != null
        && !wordReveals.existsByUserIdAndClipIdAndLineAndWord(userId, clipId, line, word)) {
      wordReveals.save(new WordReveal(users.getReferenceById(userId), clip, line, word));
    }
    return words.get(word).replaceAll("^[^\\p{L}\\p{N}]+|[^\\p{L}\\p{N}]+$", "");
  }

  /** Un clip sin líneas guardadas es una sola línea (la 0) con toda la transcripción. */
  private static String lineText(Clip clip, int line) {
    if (clip.getLines().isEmpty() && line == 0) {
      return clip.getTranscript();
    }
    if (line < 0 || line >= clip.getLines().size()) {
      throw new NotFoundException("Line not found");
    }
    return clip.getLines().get(line).getText();
  }

  public RevealResponse reveal(long clipId, UUID userId) {
    Clip clip = findAccessibleClip(clipId, userId);
    if (userId != null) {
      User user = users.getReferenceById(userId);
      attempts.save(Attempt.revealed(user, clip));
      review.record(user, clip, false);
    }
    return new RevealResponse(clip.getTranscript());
  }

  /** Un invitado solo puede practicar los clips de demo; el resto exige haber iniciado sesión. */
  private Clip findAccessibleClip(long clipId, UUID userId) {
    Clip clip = clips.findById(clipId).orElseThrow(() -> new NotFoundException("Clip not found"));
    if (userId == null && !clip.isDemo()) {
      throw new SignInRequiredException("Sign in to practice this clip");
    }
    return clip;
  }
}
