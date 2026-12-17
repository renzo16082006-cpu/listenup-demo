package com.renzo.listenup.common.error;

/** Lo que se pide no existe. Se convierte en una respuesta 404. */
public class NotFoundException extends RuntimeException {

  public NotFoundException(String message) {
    super(message);
  }
}
