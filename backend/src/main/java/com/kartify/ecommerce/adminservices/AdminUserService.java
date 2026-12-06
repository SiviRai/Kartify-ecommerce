package com.kartify.ecommerce.adminservices;

import com.kartify.ecommerce.dto.UserResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.UserRole;
import com.kartify.ecommerce.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
public class AdminUserService {

    private final UserRepository userRepository;

    public AdminUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<UserResponse> listAllUsers() {
        return userRepository.findAll().stream()
                .sorted(Comparator.comparing(User::getUserId).reversed())
                .map(UserResponse::from)
                .toList();
    }

    public UserResponse getUserById(Integer userId) {
        if (userId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return UserResponse.from(user);
    }

    @Transactional
    public UserResponse modifyUser(Map<String, Object> body) {
        if (body == null || body.get("userId") == null || body.get("userId").toString().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }

        Integer userId;
        try {
            userId = Integer.parseInt(body.get("userId").toString().trim());
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid User ID format.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));

        if (body.get("username") != null) {
            String nextUsername = body.get("username").toString().trim();
            if (nextUsername.isBlank()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Username cannot be empty.");
            }
            userRepository.findByUsernameIgnoreCase(nextUsername).ifPresent(existing -> {
                if (!existing.getUserId().equals(userId)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Username is already taken by another user.");
                }
            });
            user.setUsername(nextUsername);
        }

        if (body.get("email") != null) {
            String nextEmail = body.get("email").toString().trim();
            if (nextEmail.isBlank() || !nextEmail.contains("@")) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Valid email address is required.");
            }
            userRepository.findByEmailIgnoreCase(nextEmail).ifPresent(existing -> {
                if (!existing.getUserId().equals(userId)) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Email is already used by another user.");
                }
            });
            user.setEmail(nextEmail);
        }

        if (body.get("role") != null && !body.get("role").toString().isBlank()) {
            try {
                UserRole nextRole = UserRole.valueOf(body.get("role").toString().trim().toUpperCase());
                user.setRole(nextRole);
            } catch (IllegalArgumentException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Role must be ADMIN or CUSTOMER.");
            }
        }

        if (body.get("fullName") != null && !body.get("fullName").toString().isBlank()) {
            user.setFullName(body.get("fullName").toString().trim());
        }
        if (body.get("phone") != null && !body.get("phone").toString().isBlank()) {
            user.setPhone(body.get("phone").toString().trim());
        }

        user.setUpdatedAt(LocalDateTime.now());
        return UserResponse.from(userRepository.save(user));
    }
}
