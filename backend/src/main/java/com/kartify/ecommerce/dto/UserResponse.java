package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.UserRole;
import java.time.LocalDateTime;

public record UserResponse(
        Integer userId,
        String username,
        String fullName,
        String email,
        String phone,
        UserRole role,
        int superCoins,
        LocalDateTime createdAt
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getUserId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getSuperCoins(),
                user.getCreatedAt()
        );
    }
}
