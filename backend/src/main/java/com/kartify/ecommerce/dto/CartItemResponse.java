package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.CartItem;
import com.kartify.ecommerce.model.Product;
import java.math.BigDecimal;

public record CartItemResponse(
        Integer id,
        Integer productId,
        String name,
        String brand,
        String imageUrl,
        BigDecimal unitPrice,
        BigDecimal mrp,
        int quantity,
        BigDecimal itemTotal,
        int stock
) {
    public static CartItemResponse from(CartItem item) {
        Product p = item.getProduct();
        BigDecimal unitPrice = p.getPrice();
        BigDecimal itemTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
        return new CartItemResponse(
                item.getId(),
                p.getProductId(),
                p.getName(),
                p.getBrand(),
                p.getImageUrl(),
                unitPrice,
                p.getMrp(),
                item.getQuantity(),
                itemTotal,
                p.getStock()
        );
    }
}
