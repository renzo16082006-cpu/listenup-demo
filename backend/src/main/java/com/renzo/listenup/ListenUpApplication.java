package com.renzo.listenup;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/** {@code @EnableScheduling}: tareas periódicas, como borrar los invitados caducados. */
@SpringBootApplication
@EnableScheduling
public class ListenUpApplication {

  public static void main(String[] args) {
    SpringApplication.run(ListenUpApplication.class, args);
  }
}
