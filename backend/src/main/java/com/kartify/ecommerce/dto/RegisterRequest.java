package com.kartify.ecommerce.dto;

public record RegisterRequest(
        String username,
        String email,
        String password,
        String fullName,
        String phone,
        String otp
) {}
