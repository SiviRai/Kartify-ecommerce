package com.kartify.ecommerce.adminservices;

import com.kartify.ecommerce.dto.BusinessReportResponse;
import com.kartify.ecommerce.dto.BusinessReportResponse.CategorySalesRow;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;

@Service
public class AdminBusinessService {

    private final OrderRepository orderRepository;

    public AdminBusinessService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public BusinessReportResponse getDailyReport(LocalDate date) {
        if (date == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Date (YYYY-MM-DD) is required.");
        }
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay();
        return buildBetweenReport("DAILY", date.toString(), start, end);
    }

    public BusinessReportResponse getMonthlyReport(int month, int year) {
        if (month < 1 || month > 12) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Month must be between 1 and 12.");
        }
        if (year < 2000 || year > 2100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid 4-digit year.");
        }
        YearMonth ym = YearMonth.of(year, month);
        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.plusMonths(1).atDay(1).atStartOfDay();
        return buildBetweenReport("MONTHLY", ym.toString(), start, end);
    }

    public BusinessReportResponse getYearlyReport(int year) {
        if (year < 2000 || year > 2100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter a valid 4-digit year.");
        }
        LocalDateTime start = LocalDate.of(year, 1, 1).atStartOfDay();
        LocalDateTime end = LocalDate.of(year + 1, 1, 1).atStartOfDay();
        return buildBetweenReport("YEARLY", String.valueOf(year), start, end);
    }

    public BusinessReportResponse getOverallReport() {
        List<Object[]> summaryRows = orderRepository.aggregateSuccessOrdersOverall();
        List<Object[]> categoryRows = orderRepository.aggregateCategorySalesOverall();
        return mapToResponse("OVERALL", "All Time", summaryRows, categoryRows);
    }

    private BusinessReportResponse buildBetweenReport(
            String periodType,
            String periodLabel,
            LocalDateTime start,
            LocalDateTime end) {
        List<Object[]> summaryRows = orderRepository.aggregateSuccessOrdersBetween(start, end);
        List<Object[]> categoryRows = orderRepository.aggregateCategorySalesBetween(start, end);
        return mapToResponse(periodType, periodLabel, summaryRows, categoryRows);
    }

    private BusinessReportResponse mapToResponse(
            String periodType,
            String periodLabel,
            List<Object[]> summaryRows,
            List<Object[]> categoryRows) {

        BigDecimal totalRevenue = BigDecimal.ZERO;
        long orderCount = 0;

        if (summaryRows != null && !summaryRows.isEmpty()) {
            Object[] row = summaryRows.get(0);
            if (row[0] instanceof BigDecimal bd) {
                totalRevenue = bd;
            } else if (row[0] instanceof Number n) {
                totalRevenue = BigDecimal.valueOf(n.doubleValue());
            }
            if (row[1] instanceof Number n) {
                orderCount = n.longValue();
            }
        }

        List<CategorySalesRow> categories = categoryRows.stream()
                .map(r -> new CategorySalesRow(
                        r[0] != null ? r[0].toString() : "Uncategorized",
                        r[1] instanceof Number n ? n.longValue() : 0L,
                        r[2] instanceof BigDecimal bd ? bd
                                : (r[2] instanceof Number n ? BigDecimal.valueOf(n.doubleValue()) : BigDecimal.ZERO)
                ))
                .toList();

        long totalItemsSold = categories.stream().mapToLong(CategorySalesRow::itemsSold).sum();
        String msg = (orderCount == 0) ? "No sales in this period" : "Report generated successfully";

        return new BusinessReportResponse(
                periodType,
                periodLabel,
                totalRevenue,
                orderCount,
                totalItemsSold,
                categories,
                msg
        );
    }
}
