package com.renzo.listenup.clip;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Extrae el identificador de un vídeo (11 caracteres) de las distintas formas de URL de YouTube:
 * {@code watch?v=ID}, {@code youtu.be/ID}, {@code /embed/ID}, {@code /shorts/ID}, {@code /live/ID}.
 * También acepta el identificador solo.
 */
public final class YouTubeUrlParser {

  private static final Pattern VIDEO_ID = Pattern.compile("[A-Za-z0-9_-]{11}");
  private static final Pattern HOST_PREFIX = Pattern.compile("^(www|m|music)\\.");
  private static final Set<String> YOUTUBE_HOSTS = Set.of("youtube.com", "youtube-nocookie.com");
  private static final String SHORT_HOST = "youtu.be";
  private static final Set<String> PATHS_WITH_ID = Set.of("embed", "shorts", "live", "v");

  private YouTubeUrlParser() {}

  public static Optional<String> videoId(String input) {
    if (input == null) {
      return Optional.empty();
    }
    String text = input.trim();
    if (VIDEO_ID.matcher(text).matches()) {
      return Optional.of(text);
    }
    return parse(text).flatMap(YouTubeUrlParser::idFromUrl).filter(YouTubeUrlParser::isVideoId);
  }

  private static Optional<URI> parse(String text) {
    try {
      URI uri = URI.create(text);
      boolean isWebUrl = uri.getHost() != null && uri.getScheme().matches("https?");
      return isWebUrl ? Optional.of(uri) : Optional.empty();
    } catch (IllegalArgumentException e) {
      return Optional.empty();
    }
  }

  private static Optional<String> idFromUrl(URI uri) {
    String host = HOST_PREFIX.matcher(uri.getHost().toLowerCase()).replaceFirst("");
    List<String> path =
        Arrays.stream(uri.getPath().split("/")).filter(part -> !part.isEmpty()).toList();

    if (host.equals(SHORT_HOST)) {
      return path.stream().findFirst();
    }
    if (!YOUTUBE_HOSTS.contains(host)) {
      return Optional.empty();
    }
    if (path.size() == 2 && PATHS_WITH_ID.contains(path.get(0))) {
      return Optional.of(path.get(1));
    }
    if (path.equals(List.of("watch"))) {
      return queryParameter(uri, "v");
    }
    return Optional.empty();
  }

  private static Optional<String> queryParameter(URI uri, String name) {
    if (uri.getQuery() == null) {
      return Optional.empty();
    }
    String prefix = name + "=";
    return Arrays.stream(uri.getQuery().split("&"))
        .filter(parameter -> parameter.startsWith(prefix))
        .map(parameter -> parameter.substring(prefix.length()))
        .findFirst();
  }

  private static boolean isVideoId(String candidate) {
    return VIDEO_ID.matcher(candidate).matches();
  }
}
