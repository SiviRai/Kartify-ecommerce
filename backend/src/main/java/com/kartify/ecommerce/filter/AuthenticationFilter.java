package com.kartify.ecommerce.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kartify.ecommerce.model.JwtToken;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.UserRole;
import com.kartify.ecommerce.repository.JwtTokenRepository;
import com.kartify.ecommerce.repository.UserRepository;
import com.kartify.ecommerce.security.JwtUtil;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Map;

@Component
public class AuthenticationFilter extends OncePerRequestFilter {

    public static final String ATTR_USER = "authenticatedUser";
    public static final String ATTR_TOKEN = "authenticatedToken";
    public static final String AUTH_COOKIE_NAME = "authToken";

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final JwtTokenRepository jwtTokenRepository;
    private final ObjectMapper objectMapper;

    public AuthenticationFilter(
            JwtUtil jwtUtil,
            UserRepository userRepository,
            JwtTokenRepository jwtTokenRepository,
            ObjectMapper objectMapper) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
        this.jwtTokenRepository = jwtTokenRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        addCorsHeaders(request, response);

        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            response.setStatus(HttpServletResponse.SC_OK);
            return;
        }

        String path = request.getRequestURI();
        String method = request.getMethod();
        boolean isPublic = isPublicEndpoint(path, method);

        String token = extractToken(request);
        User authenticatedUser = resolveAuthenticatedUser(token);

        if (authenticatedUser != null) {
            request.setAttribute(ATTR_USER, authenticatedUser);
            request.setAttribute(ATTR_TOKEN, token);
        }

        if (isPublic) {
            filterChain.doFilter(request, response);
            return;
        }

        if (authenticatedUser == null) {
            writeError(response, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in to continue.");
            return;
        }

        if ((path.startsWith("/admin") || path.startsWith("/api/admin") || path.startsWith("/api/seller"))
                && authenticatedUser.getRole() != UserRole.ADMIN) {
            writeError(response, HttpServletResponse.SC_FORBIDDEN, "Forbidden: Admin access required.");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private User resolveAuthenticatedUser(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        try {
            Claims claims = jwtUtil.parseToken(token);
            JwtToken storedToken = jwtTokenRepository.findByToken(token).orElse(null);
            if (storedToken == null || storedToken.getExpiresAt().isBefore(LocalDateTime.now())) {
                if (storedToken != null) {
                    jwtTokenRepository.delete(storedToken);
                }
                return null;
            }
            Integer userId = claims.get("userId", Integer.class);
            return (userId != null)
                    ? userRepository.findById(userId).orElse(null)
                    : userRepository.findByUsernameIgnoreCase(claims.getSubject()).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    private boolean isPublicEndpoint(String path, String method) {
        if ("/api/users/register".equals(path)
                || "/api/users/register/send-otp".equals(path)
                || "/api/auth/register".equals(path)
                || "/api/auth/register/send-otp".equals(path)
                || "/api/auth/admin/register".equals(path)
                || "/api/auth/login".equals(path)
                || "/api/auth/forgot-password/request-otp".equals(path)
                || "/api/auth/forgot-password/reset".equals(path)
                || "/api/chat/status".equals(path)
                || "/api/chat/rag".equals(path)
                || "/api/products/visual-search".equals(path)
                || "/api/health".equals(path)) {
            return true;
        }
        return "GET".equalsIgnoreCase(method)
                && (path.startsWith("/api/products")
                        || "/api/categories".equals(path)
                        || "/api/coupons/active".equals(path));
    }

    private String extractToken(HttpServletRequest request) {
        if (request.getCookies() != null) {
            for (Cookie cookie : request.getCookies()) {
                if (AUTH_COOKIE_NAME.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    return cookie.getValue().trim();
                }
            }
        }
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7).trim();
        }
        if ("/api/notifications/stream".equals(request.getRequestURI())) {
            String queryToken = request.getParameter("token");
            if (queryToken != null && !queryToken.isBlank()) {
                return queryToken.trim();
            }
        }
        return null;
    }

    private void addCorsHeaders(HttpServletRequest request, HttpServletResponse response) {
        String origin = request.getHeader("Origin");
        if (origin != null && !origin.isBlank()) {
            response.setHeader("Access-Control-Allow-Origin", origin);
            response.setHeader("Vary", "Origin");
            response.setHeader("Access-Control-Allow-Credentials", "true");
            response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
            response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        }
    }

    private void writeError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getWriter(), Map.of("error", message));
    }
}
