package com.renzo.listenup.auth;

import com.renzo.listenup.user.UserResponse;

/** Lo que recibe el frontend al iniciar sesión. El refresh token va aparte, en una cookie. */
public record AuthResponse(String accessToken, UserResponse user) {}
