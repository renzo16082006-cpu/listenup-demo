package com.renzo.listenup.dictionary;

/** El diccionario externo no responde o falla: se devuelve 503 en vez de un error genérico. */
public class DictionaryUnavailableException extends RuntimeException {

  public DictionaryUnavailableException(Throwable cause) {
    super("The dictionary is not available right now. Try again in a moment.", cause);
  }
}
