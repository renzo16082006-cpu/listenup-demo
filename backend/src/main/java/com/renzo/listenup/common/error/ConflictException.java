package com.renzo.listenup.common.error;

/** La operación choca con el estado actual de los datos. Se convierte en una respuesta 409. */
public class ConflictException extends RuntimeException {

  public ConflictException(String message) {
    super(message);
  }
}
