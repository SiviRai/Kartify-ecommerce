package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.EmailVerificationOtp;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailVerificationOtp, Long> {
    Optional<EmailVerificationOtp> findTopByEmailIgnoreCaseOrderByIdDesc(String email);
    void deleteByEmailIgnoreCase(String email);
}
