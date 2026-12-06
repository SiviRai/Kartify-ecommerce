package com.kartify.ecommerce.dto;

public record CreatePaymentOrderRequest(
        Integer addressId,
        String paymentMethod,
        Integer buyNowProductId,
        Integer buyNowQuantity,
        String couponCode,
        Boolean useSuperCoins
) {}
