package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    Optional<Category> findByCategoryNameIgnoreCase(String categoryName);
    List<Category> findAllByOrderByCategoryNameAsc();
}
