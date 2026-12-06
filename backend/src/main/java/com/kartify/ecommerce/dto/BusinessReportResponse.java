package com.kartify.ecommerce.dto;

import java.math.BigDecimal;
import java.util.List;

public record BusinessReportResponse(
        String periodType,
        String periodLabel,
        BigDecimal totalRevenue,
        long orderCount,
        long totalItemsSold,
        List<CategorySalesRow> categories,
        String message
) {
    public record CategorySalesRow(
            String category,
            long itemsSold,
            BigDecimal revenue
    ) {}
}
