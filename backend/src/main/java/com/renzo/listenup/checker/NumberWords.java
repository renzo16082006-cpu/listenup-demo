package com.renzo.listenup.checker;

import java.util.List;
import java.util.regex.Pattern;

/** Escribe con letras los números del 0 al 20, para que "2" y "two" cuenten como lo mismo. */
final class NumberWords {

  private static final List<String> WORDS =
      List.of(
          "zero",
          "one",
          "two",
          "three",
          "four",
          "five",
          "six",
          "seven",
          "eight",
          "nine",
          "ten",
          "eleven",
          "twelve",
          "thirteen",
          "fourteen",
          "fifteen",
          "sixteen",
          "seventeen",
          "eighteen",
          "nineteen",
          "twenty");

  private static final Pattern ONE_OR_TWO_DIGITS = Pattern.compile("\\d{1,2}");

  private NumberWords() {}

  /** Devuelve el número escrito con letras, o el mismo texto si no es un número del 0 al 20. */
  static String toWord(String token) {
    if (!ONE_OR_TWO_DIGITS.matcher(token).matches()) {
      return token;
    }
    int number = Integer.parseInt(token);
    return number < WORDS.size() ? WORDS.get(number) : token;
  }
}
