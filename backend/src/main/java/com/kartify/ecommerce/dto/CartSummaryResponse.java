package com.kartify.ecommerce.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartSummaryResponse(
        List<CartItemResponse> items,
        int totalProducts,
        int totalQuantity,
        BigDecimal mrpTotal,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal shipping,
        BigDecimal deliveryFee,
        BigDecimal total,
        BigDecimal totalAmount
) {}
