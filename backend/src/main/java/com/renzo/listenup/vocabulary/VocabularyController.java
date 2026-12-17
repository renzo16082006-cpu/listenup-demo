package com.renzo.listenup.vocabulary;

import com.renzo.listenup.common.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/vocabulary")
public class VocabularyController {

  private final VocabularyService service;

  public VocabularyController(VocabularyService service) {
    this.service = service;
  }

  @GetMapping
  public List<VocabularyResponse> list(@AuthenticationPrincipal Jwt token) {
    return service.list(CurrentUser.id(token));
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public VocabularyResponse add(
      @Valid @RequestBody VocabularyRequest request, @AuthenticationPrincipal Jwt token) {
    return service.add(CurrentUser.id(token), request);
  }

  /** Tarjetas de "My words" que tocan hoy. */
  @GetMapping("/due")
  public List<VocabularyResponse> due(@AuthenticationPrincipal Jwt token) {
    return service.due(CurrentUser.id(token));
  }

  public record ReviewRequest(@NotNull Boolean known) {}

  @PostMapping("/{id}/review")
  public VocabularyResponse review(
      @PathVariable long id,
      @Valid @RequestBody ReviewRequest request,
      @AuthenticationPrincipal Jwt token) {
    return service.review(CurrentUser.id(token), id, request.known());
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable long id, @AuthenticationPrincipal Jwt token) {
    service.delete(CurrentUser.id(token), id);
  }
}
