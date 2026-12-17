package com.renzo.listenup.clip;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;

/**
 * Una frase de la escena y el segundo del vídeo en que empieza. Si no tiene fin propio ({@code
 * endSeconds} nulo), termina donde empieza la siguiente.
 */
@Embeddable
public class ClipLine {

  private BigDecimal startSeconds;

  private BigDecimal endSeconds;

  @Column(name = "line_text")
  private String text;

  /** Constructor vacío que necesita JPA. */
  protected ClipLine() {}

  ClipLine(BigDecimal startSeconds, BigDecimal endSeconds, String text) {
    this.startSeconds = startSeconds;
    this.endSeconds = endSeconds;
    this.text = text;
  }

  public BigDecimal getStartSeconds() {
    return startSeconds;
  }

  /** Fin ajustado a mano; {@code null} si la línea acaba donde empieza la siguiente. */
  public BigDecimal getEndSeconds() {
    return endSeconds;
  }

  public String getText() {
    return text;
  }
}
