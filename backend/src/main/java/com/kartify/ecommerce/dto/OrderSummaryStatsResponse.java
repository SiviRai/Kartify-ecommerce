package com.kartify.ecommerce.dto;

import java.math.BigDecimal;

public record OrderSummaryStatsResponse(
        int totalOrders,
        int activeOrders,
        int deliveredOrders,
        int cancelledOrders,
        int returnedOrders,
        BigDecimal totalSpent
) {}
