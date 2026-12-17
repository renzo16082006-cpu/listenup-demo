package com.renzo.listenup.checker;

/** Resultado de comparar una palabra de la frase correcta con lo que escribió el usuario. */
public enum TokenStatus {
  /** La palabra es correcta. */
  CORRECT,
  /** Casi correcta: solo se diferencia en una o dos letras. Cuenta la mitad. */
  MISSPELLED,
  /** El usuario escribió otra palabra en su lugar. */
  WRONG,
  /** La palabra estaba en la frase correcta y el usuario no la escribió. */
  MISSING,
  /** El usuario escribió una palabra que no estaba en la frase correcta. */
  EXTRA
}
