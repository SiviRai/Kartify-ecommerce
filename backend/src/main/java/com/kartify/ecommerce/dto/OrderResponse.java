package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.Order;
import com.kartify.ecommerce.model.OrderStatus;
import com.kartify.ecommerce.model.Product;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record OrderResponse(
        String id,
        String orderId,
        String orderNumber,
        String username,
        BigDecimal subtotal,
        BigDecimal discountAmount,
        BigDecimal deliveryFee,
        String couponCode,
        BigDecimal couponDiscount,
        int coinsUsed,
        int coinsEarned,
        BigDecimal totalAmount,
        String status,
        String orderStatus,
        String paymentMethod,
        String paymentStatus,
        String paymentId,
        String transactionId,
        String deliveryName,
        String deliveryPhone,
        String deliveryAddressText,
        String deliveryPartnerName,
        String returnReason,
        String deliveryOtp,
        boolean deliveryOtpVerified,
        String customerEmail,
        List<OrderItemResponse> items,
        List<OrderTrackingEventResponse> trackingEvents,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static OrderResponse from(Order order) {
        return from(order, null, false);
    }

    public static OrderResponse from(Order order, Map<Integer, Product> productMap) {
        return from(order, productMap, false);
    }

    public static OrderResponse from(Order order, Map<Integer, Product> productMap, boolean includeCustomerOtp) {
        String visibleDeliveryOtp = (includeCustomerOtp
                && order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                && !order.isDeliveryOtpVerified())
                ? order.getDeliveryOtpCode()
                : null;
        return new OrderResponse(
                order.getOrderId(),
                order.getOrderId(),
                order.getOrderNumber(),
                order.getUser() != null ? order.getUser().getUsername() : "",
                order.getSubtotal(),
                order.getDiscountAmount(),
                order.getDeliveryFee(),
                order.getCouponCode(),
                order.getCouponDiscount(),
                order.getCoinsUsed(),
                order.getCoinsEarned(),
                order.getTotalAmount(),
                order.getStatus() != null ? order.getStatus().name() : "",
                order.getOrderStatus() != null ? order.getOrderStatus().name() : "",
                order.getPaymentMethod() != null ? order.getPaymentMethod().name() : "",
                order.getPaymentStatus() != null ? order.getPaymentStatus().name() : "",
                order.getPaymentId(),
                order.getTransactionId(),
                order.getDeliveryName(),
                order.getDeliveryPhone(),
                order.getDeliveryAddressText(),
                order.getDeliveryPartnerName(),
                order.getReturnReason(),
                visibleDeliveryOtp,
                order.isDeliveryOtpVerified(),
                order.getCustomerEmail(),
                order.getItems().stream().map(it -> OrderItemResponse.from(it, productMap)).toList(),
                order.getTrackingEvents().stream().map(OrderTrackingEventResponse::from).toList(),
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
