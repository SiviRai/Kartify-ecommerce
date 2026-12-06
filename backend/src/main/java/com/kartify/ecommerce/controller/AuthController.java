package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.AuthResponse;
import com.kartify.ecommerce.dto.LoginRequest;
import com.kartify.ecommerce.dto.RegisterRequest;
import com.kartify.ecommerce.dto.UserResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    @Value("${kartify.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${kartify.cookie.same-site:Lax}")
    private String cookieSameSite;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    private ResponseCookie buildAuthCookie(String value, long maxAgeSeconds) {
        return ResponseCookie.from(AuthenticationFilter.AUTH_COOKIE_NAME, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .maxAge(maxAgeSeconds)
                .sameSite(cookieSameSite)
                .build();
    }

    @PostMapping("/register/send-otp")
    public ResponseEntity<Map<String, Object>> sendRegistrationOtp(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String username = body != null ? body.get("username") : null;
        String fullName = body != null ? body.get("fullName") : null;
        return ResponseEntity.ok(authService.sendRegistrationOtp(email, username, fullName));
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> registerAlias(@RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/admin/register")
    public ResponseEntity<UserResponse> registerAdmin(@RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerAdmin(request));
    }

    @PostMapping("/forgot-password/request-otp")
    public ResponseEntity<Map<String, Object>> requestResetOtp(@RequestBody Map<String, String> body) {
        String identifier = body != null ? body.get("identifier") : null;
        String portal = body != null ? body.get("portal") : null;
        return ResponseEntity.ok(authService.requestPasswordResetOtp(identifier, portal));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<Map<String, String>> resetPassword(@RequestBody Map<String, String> body) {
        String identifier = body != null ? body.get("identifier") : null;
        String otp = body != null ? body.get("otp") : null;
        String newPassword = body != null ? body.get("newPassword") : null;
        authService.resetPasswordWithOtp(identifier, otp, newPassword);
        return ResponseEntity.ok(Map.of("message", "Password reset successful. Please sign in with your new password."));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@RequestBody LoginRequest request) {
        AuthService.LoginResult result = authService.login(request);
        ResponseCookie cookie = buildAuthCookie(result.token(), 3600);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest request) {
        String token = (String) request.getAttribute(AuthenticationFilter.ATTR_TOKEN);
        authService.logout(token);
        ResponseCookie clearCookie = buildAuthCookie("", 0);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(Map.of("message", "Logged out successfully"));
    }
}
