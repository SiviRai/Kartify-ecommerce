package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.AuthResponse;
import com.kartify.ecommerce.dto.LoginRequest;
import com.kartify.ecommerce.dto.RegisterRequest;
import com.kartify.ecommerce.dto.UserResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.CoinTransaction;
import com.kartify.ecommerce.model.EmailVerificationOtp;
import com.kartify.ecommerce.model.JwtToken;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.UserRole;
import com.kartify.ecommerce.repository.CoinTransactionRepository;
import com.kartify.ecommerce.repository.EmailOtpRepository;
import com.kartify.ecommerce.repository.JwtTokenRepository;
import com.kartify.ecommerce.repository.UserRepository;
import com.kartify.ecommerce.security.JwtUtil;
import com.kartify.ecommerce.security.PasswordUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.regex.Pattern;

@Service
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final SecureRandom OTP_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final JwtTokenRepository jwtTokenRepository;
    private final EmailOtpRepository emailOtpRepository;
    private final JwtUtil jwtUtil;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final CoinTransactionRepository coinTransactionRepository;

    public AuthService(
            UserRepository userRepository,
            JwtTokenRepository jwtTokenRepository,
            EmailOtpRepository emailOtpRepository,
            JwtUtil jwtUtil,
            NotificationService notificationService,
            EmailService emailService,
            CoinTransactionRepository coinTransactionRepository) {
        this.userRepository = userRepository;
        this.jwtTokenRepository = jwtTokenRepository;
        this.emailOtpRepository = emailOtpRepository;
        this.jwtUtil = jwtUtil;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.coinTransactionRepository = coinTransactionRepository;
    }

    @Transactional
    public Map<String, Object> sendRegistrationOtp(String emailRaw, String usernameRaw, String fullNameRaw) {
        if (isBlank(emailRaw)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter your email address first.");
        }
        String email = emailRaw.trim().toLowerCase();
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email already registered.");
        }
        if (!isBlank(usernameRaw) && userRepository.existsByUsernameIgnoreCase(usernameRaw.trim())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Username already taken.");
        }

        String otp = String.valueOf(100000 + OTP_RANDOM.nextInt(900000));
        emailOtpRepository.deleteByEmailIgnoreCase(email);

        EmailVerificationOtp record = new EmailVerificationOtp();
        record.setEmail(email);
        record.setOtpHash(PasswordUtil.hashPassword(otp));
        record.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        emailOtpRepository.save(record);

        String recipientName = !isBlank(fullNameRaw) ? fullNameRaw.trim() : (!isBlank(usernameRaw) ? usernameRaw.trim() : "User");
        emailService.sendOtpEmailRequired(
                email,
                recipientName,
                "Kartify Sign-Up Verification OTP",
                "Verify Your Email Address",
                "Use the 6-digit verification OTP below to complete your Kartify account registration:",
                otp,
                10
        );

        return Map.of(
                "sent", true,
                "maskedEmail", maskEmail(email),
                "expiresInMinutes", 10,
                "message", "6-digit Verification OTP sent to " + maskEmail(email) + ". Please check your inbox."
        );
    }

    @Transactional
    public UserResponse register(RegisterRequest req) {
        User saved = createAccount(req, UserRole.CUSTOMER);
        CoinTransaction bonusTx = new CoinTransaction();
        bonusTx.setUser(saved);
        bonusTx.setType("BONUS");
        bonusTx.setCoins(saved.getSuperCoins());
        bonusTx.setDescription("Welcome Bonus: " + saved.getSuperCoins() + " Kartify SuperCoins added!");
        coinTransactionRepository.save(bonusTx);
        notificationService.notifyUser(
                saved,
                "Welcome to Kartify!",
                "Hi " + saved.getFullName() + ", your Kartify customer account (@" + saved.getUsername() + ") is ready with 100 Bonus SuperCoins!",
                "REGISTER",
                String.valueOf(saved.getUserId()),
                null
        );
        notificationService.notifyAdmins(
                "New Customer Registered",
                saved.getFullName() + " (@" + saved.getUsername() + ", " + saved.getEmail() + ") created an account.",
                "ADMIN_ALERT",
                String.valueOf(saved.getUserId())
        );
        return UserResponse.from(saved);
    }

    @Transactional
    public UserResponse registerAdmin(RegisterRequest req) {
        User saved = createAccount(req, UserRole.ADMIN);
        notificationService.notifyUser(
                saved,
                "Welcome to Kartify Admin!",
                "Hi " + saved.getFullName() + ", your administrator account (@" + saved.getUsername() + ") is active.",
                "REGISTER",
                String.valueOf(saved.getUserId()),
                null
        );
        return UserResponse.from(saved);
    }

    private User createAccount(RegisterRequest req, UserRole role) {
        if (req == null || isBlank(req.username()) || isBlank(req.email()) || isBlank(req.password())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Username, email, and password are required.");
        }

        String username = req.username().trim();
        String email = req.email().trim().toLowerCase();
        String password = req.password();

        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid email address.");
        }
        if (password.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Password must be at least 6 characters.");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Username already taken.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email already registered.");
        }

        if (isBlank(req.otp())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter the 6-digit OTP sent to your email.");
        }
        EmailVerificationOtp otpRecord = emailOtpRepository.findTopByEmailIgnoreCaseOrderByIdDesc(email)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Please click Send Email OTP first."));
        if (otpRecord.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Email verification OTP has expired. Please request a new OTP.");
        }
        if (!PasswordUtil.matches(req.otp().trim(), otpRecord.getOtpHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid 6-digit Email OTP. Please check your inbox and try again.");
        }
        emailOtpRepository.deleteByEmailIgnoreCase(email);

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName(!isBlank(req.fullName()) ? req.fullName().trim() : username);
        user.setPhone(!isBlank(req.phone()) ? req.phone().trim() : "0000000000");
        user.setPasswordHash(PasswordUtil.hashPassword(password));
        user.setRole(role);

        User saved = userRepository.save(user);
        emailService.sendEmailIfConfigured(
                saved.getEmail(),
                saved.getFullName(),
                "Welcome to Kartify!",
                "Account Verified & Created",
                "Your Kartify " + role.name().toLowerCase() + " account (@" + saved.getUsername() + ") is now active.",
                null
        );
        return saved;
    }

    @Transactional
    public LoginResult login(LoginRequest req) {
        String identifier = !isBlank(req != null ? req.username() : null)
                ? req.username().trim()
                : (!isBlank(req != null ? req.email() : null) ? req.email().trim() : "");
        String password = req != null && req.password() != null ? req.password() : "";

        if (identifier.isBlank() || password.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        User user = userRepository.findByUsernameIgnoreCase(identifier)
                .or(() -> userRepository.findByEmailIgnoreCase(identifier))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password"));

        if (!PasswordUtil.matches(password, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        String token = jwtUtil.generateToken(user.getUserId(), user.getUsername(), user.getRole().name());
        JwtToken jwtToken = new JwtToken();
        jwtToken.setUser(user);
        jwtToken.setToken(token);
        jwtToken.setExpiresAt(LocalDateTime.now().plus(jwtUtil.getExpirationMs(), ChronoUnit.MILLIS));
        jwtTokenRepository.save(jwtToken);

        notificationService.notifyUser(
                user,
                "Sign-In Alert",
                "Welcome back, " + user.getFullName() + "! You signed in to Kartify just now.",
                "LOGIN",
                String.valueOf(user.getUserId()),
                null
        );
        if (user.getRole() == UserRole.CUSTOMER) {
            notificationService.notifyAdmins(
                    "Customer Signed In",
                    user.getFullName() + " (@" + user.getUsername() + ") logged into the store.",
                    "ADMIN_ALERT",
                    String.valueOf(user.getUserId())
            );
        }

        return new LoginResult(token, new AuthResponse(user.getUsername(), user.getRole(), UserResponse.from(user), token));
    }

    @Transactional
    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            jwtTokenRepository.deleteByToken(token);
        }
    }

    public UserResponse updateProfile(User currentUser, String fullName, String phone) {
        if (!isBlank(fullName)) {
            currentUser.setFullName(fullName.trim());
        }
        if (!isBlank(phone)) {
            currentUser.setPhone(phone.trim());
        }
        currentUser.setUpdatedAt(LocalDateTime.now());
        return UserResponse.from(userRepository.save(currentUser));
    }

    @Transactional
    public Map<String, Object> requestPasswordResetOtp(String identifier, String portal) {
        if (isBlank(identifier)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter your username or email.");
        }
        String cleanId = identifier.trim();
        User user = userRepository.findByUsernameIgnoreCase(cleanId)
                .or(() -> userRepository.findByEmailIgnoreCase(cleanId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "No account found with that username or email."));

        if ("ADMIN".equalsIgnoreCase(portal) && user.getRole() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "This account is a Customer account. Please use Customer Forgot Password.");
        }

        String otp = String.valueOf(100000 + OTP_RANDOM.nextInt(900000));
        user.setResetOtpHash(PasswordUtil.hashPassword(otp));
        user.setResetOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        emailService.sendOtpEmailRequired(
                user.getEmail(),
                user.getFullName(),
                "Kartify Password Reset OTP",
                "Password Reset Verification",
                "We received a request to reset the password for your Kartify account (@" + user.getUsername() + "). Use this 6-digit OTP to set a new password:",
                otp,
                10
        );

        notificationService.notifyUser(
                user,
                "Password Reset OTP Sent",
                "A 6-digit Password Reset OTP has been sent to " + maskEmail(user.getEmail()) + ".",
                "PASSWORD_RESET_OTP",
                String.valueOf(user.getUserId()),
                null
        );

        return Map.of(
                "sent", true,
                "username", user.getUsername(),
                "maskedEmail", maskEmail(user.getEmail()),
                "expiresInMinutes", 10,
                "message", "6-digit Password Reset OTP has been sent to " + maskEmail(user.getEmail()) + "."
        );
    }

    @Transactional
    public void resetPasswordWithOtp(String identifier, String otp, String newPassword) {
        if (isBlank(identifier) || isBlank(otp) || isBlank(newPassword)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Username/email, 6-digit OTP, and new password are required.");
        }
        if (newPassword.length() < 6) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters.");
        }
        String cleanId = identifier.trim();
        User user = userRepository.findByUsernameIgnoreCase(cleanId)
                .or(() -> userRepository.findByEmailIgnoreCase(cleanId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Account not found."));

        if (isBlank(user.getResetOtpHash()) || user.getResetOtpExpiresAt() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please request a Password Reset OTP first.");
        }
        if (user.getResetOtpExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reset OTP has expired. Please request a new OTP.");
        }
        if (!PasswordUtil.matches(otp.trim(), user.getResetOtpHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid 6-digit Reset OTP.");
        }

        user.setPasswordHash(PasswordUtil.hashPassword(newPassword));
        user.setResetOtpHash(null);
        user.setResetOtpExpiresAt(null);
        user.setUpdatedAt(LocalDateTime.now());
        userRepository.save(user);

        notificationService.notifyUser(
                user,
                "Password Changed",
                "Your Kartify password was successfully reset. If this wasn't you, contact support immediately.",
                "SECURITY",
                String.valueOf(user.getUserId()),
                null
        );
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "registered email";
        String[] parts = email.split("@", 2);
        String name = parts[0];
        String visible = name.length() <= 2 ? name.substring(0, 1) : name.substring(0, 2);
        return visible + "***@" + parts[1];
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }

    public record LoginResult(String token, AuthResponse response) {}
}
