package com.renzo.listenup.wordofday;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Palabra poco común con su significado. Solo se lee: las filas vienen de la migración V4. */
@Entity
@Table(name = "word_of_the_day")
class WordOfTheDay {

  @Id private Long id;

  private String word;
  private String meaningEs;
  private String exampleEn;

  /** Constructor vacío que necesita JPA. */
  protected WordOfTheDay() {}

  String getWord() {
    return word;
  }

  String getMeaningEs() {
    return meaningEs;
  }

  String getExampleEn() {
    return exampleEn;
  }
}
