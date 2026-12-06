package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CouponRepository extends JpaRepository<Coupon, Integer> {
    Optional<Coupon> findByCodeIgnoreCase(String code);
    List<Coupon> findAllByOrderByIdDesc();
    List<Coupon> findByActiveTrueOrderByIdDesc();
}
