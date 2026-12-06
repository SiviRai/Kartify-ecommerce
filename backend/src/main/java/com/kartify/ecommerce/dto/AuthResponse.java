package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.UserRole;

public record AuthResponse(
        String username,
        UserRole role,
        UserResponse user,
        String token
) {}
