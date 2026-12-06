package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.ProductReview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductReviewRepository extends JpaRepository<ProductReview, Integer> {
    List<ProductReview> findByProductProductIdOrderByCreatedAtDesc(Integer productId);
}
