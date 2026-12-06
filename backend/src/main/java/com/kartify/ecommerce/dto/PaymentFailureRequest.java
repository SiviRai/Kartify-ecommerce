package com.kartify.ecommerce.dto;

public record PaymentFailureRequest(
        String razorpayOrderId,
        String razorpayPaymentId,
        String reason
) {}
