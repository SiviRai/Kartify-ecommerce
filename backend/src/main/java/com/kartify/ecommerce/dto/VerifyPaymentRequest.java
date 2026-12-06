package com.kartify.ecommerce.dto;

public record VerifyPaymentRequest(
        String razorpayOrderId,
        String razorpayPaymentId,
        String razorpaySignature,
        Integer addressId,
        String paymentMethod,
        Integer buyNowProductId,
        Integer buyNowQuantity,
        String couponCode,
        Boolean useSuperCoins
) {}
