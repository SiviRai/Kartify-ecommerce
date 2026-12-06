package com.kartify.ecommerce.dto;

public record LoginRequest(
        String username,
        String email,
        String password
) {}
