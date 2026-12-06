package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.JwtToken;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface JwtTokenRepository extends JpaRepository<JwtToken, Integer> {
    Optional<JwtToken> findByToken(String token);
    void deleteByToken(String token);
}
