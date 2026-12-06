package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.RegisterRequest;
import com.kartify.ecommerce.dto.UserResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register/send-otp")
    public Map<String, Object> sendRegistrationOtp(@RequestBody Map<String, String> body) {
        return authService.sendRegistrationOtp(
                body != null ? body.get("email") : null,
                body != null ? body.get("username") : null,
                body != null ? body.get("fullName") : null
        );
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @GetMapping("/me")
    public UserResponse getProfile(HttpServletRequest request) {
        User currentUser = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return UserResponse.from(currentUser);
    }

    @PutMapping("/me")
    public UserResponse updateProfile(HttpServletRequest request, @RequestBody Map<String, String> body) {
        User currentUser = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return authService.updateProfile(currentUser, body.get("fullName"), body.get("phone"));
    }
}
