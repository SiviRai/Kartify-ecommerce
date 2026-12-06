package com.kartify.ecommerce.dto;

import java.math.BigDecimal;

public record CreatePaymentOrderResponse(
        Integer paymentId,
        String razorpayOrderId,
        String keyId,
        long amount,
        BigDecimal amountInRupees,
        String currency,
        String receipt,
        String status,
        String customerName,
        String customerEmail,
        String customerPhone
) {}
