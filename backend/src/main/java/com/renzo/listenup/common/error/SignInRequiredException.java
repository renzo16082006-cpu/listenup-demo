package com.renzo.listenup.common.error;

/** La acción exige haber iniciado sesión. Se convierte en una respuesta 401. */
public class SignInRequiredException extends RuntimeException {

  public SignInRequiredException(String message) {
    super(message);
  }
}
