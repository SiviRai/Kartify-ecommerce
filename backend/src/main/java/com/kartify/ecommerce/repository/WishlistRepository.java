package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.WishlistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WishlistRepository extends JpaRepository<WishlistItem, Long> {
    List<WishlistItem> findByUserUserIdOrderByCreatedAtDesc(Integer userId);
    Optional<WishlistItem> findByUserUserIdAndProductProductId(Integer userId, Integer productId);
    List<WishlistItem> findByProductProductId(Integer productId);
}
