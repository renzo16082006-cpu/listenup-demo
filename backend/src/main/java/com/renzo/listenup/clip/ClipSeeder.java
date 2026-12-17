package com.renzo.listenup.clip;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.PropertyNamingStrategies;
import com.fasterxml.jackson.databind.annotation.JsonNaming;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Carga inicial de clips. Si existe {@code seed/clips.json} y todavía no hay ningún clip, los
 * importa al arrancar. El archivo de ejemplo ({@code clips.example.json}) nunca se importa: hay que
 * copiarlo a {@code clips.json} y rellenarlo con vídeos reales.
 *
 * <p>Después importa, por orden de nombre, cada tanda de {@code seed/batches/*.json} que aún no
 * esté en la tabla {@code seed_batches}. Así las escenas nuevas llegan también a una base de datos
 * que ya tiene clips, y cada tanda entra una sola vez (lo que se borre a mano no vuelve).
 */
@Component
public class ClipSeeder implements ApplicationRunner {

  private static final Resource SEED_FILE = new ClassPathResource("seed/clips.json");
  private static final String BATCHES = "classpath*:seed/batches/*.json";

  private final ClipService clipService;
  private final ClipRepository clips;
  private final ClipCollectionRepository collections;
  private final ObjectMapper objectMapper;
  private final Validator validator;
  private final JdbcTemplate jdbc;
  private final TransactionTemplate transaction;

  public ClipSeeder(
      ClipService clipService,
      ClipRepository clips,
      ClipCollectionRepository collections,
      ObjectMapper objectMapper,
      Validator validator,
      JdbcTemplate jdbc,
      TransactionTemplate transaction) {
    this.clipService = clipService;
    this.clips = clips;
    this.collections = collections;
    this.objectMapper = objectMapper;
    this.validator = validator;
    this.jdbc = jdbc;
    this.transaction = transaction;
  }

  @Override
  public void run(ApplicationArguments args) throws IOException {
    if (SEED_FILE.exists() && clips.count() == 0) {
      importFrom(SEED_FILE);
    }
    importNewBatches(BATCHES);
  }

  /**
   * Importa las tandas del patrón que no estén ya en {@code seed_batches}, cada una entera o nada.
   */
  void importNewBatches(String pattern) throws IOException {
    Resource[] batches = new PathMatchingResourcePatternResolver().getResources(pattern);
    Arrays.sort(batches, Comparator.comparing(Resource::getFilename));
    for (Resource batch : batches) {
      String name = batch.getFilename();
      Integer done =
          jdbc.queryForObject(
              "SELECT count(*) FROM seed_batches WHERE name = ?", Integer.class, name);
      if (done == 0) {
        transaction.executeWithoutResult(status -> {
          try {
            importFrom(batch);
          } catch (IOException e) {
            throw new UncheckedIOException(e);
          }
          jdbc.update("INSERT INTO seed_batches (name) VALUES (?)", name);
        });
      }
    }
  }

  /** Importa todos los clips del archivo. Si alguno no es válido, falla sin importar ninguno. */
  void importFrom(Resource file) throws IOException {
    List<ClipRequest> requests;
    try (InputStream input = file.getInputStream()) {
      SeedClip[] seedClips = objectMapper.readValue(input, SeedClip[].class);
      requests = List.of(seedClips).stream().map(this::toRequest).toList();
    }
    requests.forEach(this::requireValid);
    requests.forEach(clipService::create);
  }

  private ClipRequest toRequest(SeedClip seed) {
    ClipCollection collection =
        collections
            .findByNameIgnoreCase(seed.collection())
            .orElseThrow(
                () -> new IllegalStateException("Unknown collection: " + seed.collection()));
    return new ClipRequest(
        collection.getId(),
        seed.youtubeVideoId(),
        seed.startSeconds(),
        seed.endSeconds(),
        seed.transcript(),
        seed.level(),
        seed.accent(),
        seed.sourceName(),
        seed.sourceUrl(),
        seed.isDemo(),
        seed.hints(),
        seed.lines() == null
            ? List.of()
            : seed.lines().stream()
                .map(line ->
                    new ClipLineRequest(line.startSeconds(), line.endSeconds(), line.text()))
                .toList(),
        false,
        seed.title());
  }

  private void requireValid(ClipRequest request) {
    Set<ConstraintViolation<ClipRequest>> problems = validator.validate(request);
    if (!problems.isEmpty()) {
      String details =
          problems.stream()
              .map(problem -> problem.getPropertyPath() + " " + problem.getMessage())
              .sorted()
              .collect(Collectors.joining("; "));
      throw new IllegalStateException(
          "Invalid clip in seed file (video " + request.youtubeUrl() + "): " + details);
    }
  }

  /** Formato de cada clip en el archivo JSON, con los nombres en snake_case. */
  @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
  record SeedClip(
      String collection,
      String youtubeVideoId,
      BigDecimal startSeconds,
      BigDecimal endSeconds,
      String transcript,
      Level level,
      Accent accent,
      String sourceName,
      String sourceUrl,
      boolean isDemo,
      List<String> hints,
      List<SeedLine> lines,
      String title) {}

  /**
   * Una línea de la escena ({@code end_seconds} es opcional); si un clip no trae líneas, es una
   * sola frase.
   */
  @JsonNaming(PropertyNamingStrategies.SnakeCaseStrategy.class)
  record SeedLine(BigDecimal startSeconds, BigDecimal endSeconds, String text) {}
}
