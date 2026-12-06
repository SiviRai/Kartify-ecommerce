package com.kartify.ecommerce.dto;

public record VerifyPaymentResponse(
        boolean verified,
        String message,
        PaymentResponse payment,
        OrderResponse order,
        int cartCount
) {}
