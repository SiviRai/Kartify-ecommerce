package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.Product;
import java.math.BigDecimal;
import java.util.List;

public record ProductResponse(
        Integer id,
        String name,
        String brand,
        String description,
        BigDecimal price,
        BigDecimal mrp,
        int stock,
        Integer categoryId,
        String category,
        String imageUrl,
        List<String> imageUrls,
        String highlights,
        double rating,
        int reviewCount,
        String sellerName
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getProductId(),
                product.getName(),
                product.getBrand(),
                product.getDescription(),
                product.getPrice(),
                product.getMrp(),
                product.getStock(),
                product.getCategoryId(),
                product.getCategory(),
                product.getImageUrl(),
                product.getImageUrls(),
                product.getHighlights(),
                product.getRating(),
                product.getReviewCount(),
                product.getSellerName()
        );
    }
}
