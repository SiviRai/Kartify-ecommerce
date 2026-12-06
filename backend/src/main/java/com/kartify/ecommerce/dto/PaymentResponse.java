package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.Payment;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Integer id,
        String orderNumber,
        String razorpayOrderId,
        String razorpayPaymentId,
        String transactionId,
        String paymentMethod,
        String paymentDetailsMasked,
        BigDecimal amount,
        String currency,
        String status,
        String failureReason,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getId(),
                p.getOrderNumber(),
                p.getRazorpayOrderId(),
                p.getRazorpayPaymentId(),
                p.getTransactionId(),
                p.getPaymentMethod() != null ? p.getPaymentMethod().name() : "",
                p.getPaymentDetailsMasked(),
                p.getAmount(),
                p.getCurrency(),
                p.getStatus() != null ? p.getStatus().name() : "",
                p.getFailureReason(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}
