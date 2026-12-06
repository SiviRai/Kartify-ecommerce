package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.OrderItem;
import com.kartify.ecommerce.model.Product;
import java.math.BigDecimal;
import java.util.Map;

public record OrderItemResponse(
        Integer id,
        Integer productId,
        String productName,
        String description,
        String productImage,
        int quantity,
        BigDecimal pricePerUnit,
        BigDecimal unitPrice,
        BigDecimal totalPrice,
        BigDecimal lineTotal
) {
    public static OrderItemResponse from(OrderItem item) {
        return from(item, null);
    }

    public static OrderItemResponse from(OrderItem item, Map<Integer, Product> productMap) {
        String desc = "";
        if (productMap != null && item.getProductId() != null) {
            Product p = productMap.get(item.getProductId());
            if (p != null && p.getDescription() != null) {
                desc = p.getDescription();
            }
        }
        return new OrderItemResponse(
                item.getId(),
                item.getProductId(),
                item.getProductName(),
                desc,
                item.getProductImage(),
                item.getQuantity(),
                item.getPricePerUnit(),
                item.getUnitPrice(),
                item.getTotalPrice(),
                item.getLineTotal()
        );
    }
}
