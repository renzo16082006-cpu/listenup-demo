package com.renzo.listenup.dictionary;

import java.util.List;

/**
 * Cómo se pronuncia una palabra: una entrada por acento con grabación (primero US, que es el acento
 * de las series), o solo la transcripción si no hay ninguna grabación.
 */
public record PronunciationResponse(String word, List<Sound> sounds) {

  /**
   * @param accent "US", "UK" o "AU", o {@code null} si no se sabe
   * @param ipa transcripción fonética ("/ʃɪp/"), o {@code null}
   * @param audioUrl grabación de una persona (Wikimedia Commons), o {@code null}
   */
  public record Sound(String accent, String ipa, String audioUrl) {}
}
