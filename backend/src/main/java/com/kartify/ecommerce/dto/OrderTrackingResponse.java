package com.kartify.ecommerce.dto;

import java.util.List;

public record OrderTrackingResponse(
        String orderId,
        String orderNumber,
        String orderStatus,
        String paymentStatus,
        String deliveryPartnerName,
        List<OrderTrackingEventResponse> trackingEvents
) {}
