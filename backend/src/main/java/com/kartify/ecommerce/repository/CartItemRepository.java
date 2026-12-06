package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.CartItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Integer> {
    List<CartItem> findByUserUserIdOrderByIdDesc(Integer userId);
    Optional<CartItem> findByUserUserIdAndProductProductId(Integer userId, Integer productId);
    void deleteByUserUserId(Integer userId);

    @Modifying
    @Query("DELETE FROM CartItem c WHERE c.product.productId = :productId")
    void deleteByProductProductId(@Param("productId") Integer productId);
}
