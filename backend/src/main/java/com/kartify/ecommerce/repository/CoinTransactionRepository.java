package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.CoinTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CoinTransactionRepository extends JpaRepository<CoinTransaction, Long> {
    List<CoinTransaction> findByUserUserIdOrderByCreatedAtDesc(Integer userId);
}
