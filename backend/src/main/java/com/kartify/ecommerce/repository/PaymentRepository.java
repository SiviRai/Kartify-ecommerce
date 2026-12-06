package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    List<Payment> findByUserIdOrderByCreatedAtDesc(Integer userId);
    List<Payment> findAllByOrderByCreatedAtDesc();
    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);
    Optional<Payment> findByIdAndUserId(Integer id, Integer userId);
    Optional<Payment> findByOrderOrderId(String orderId);
}
