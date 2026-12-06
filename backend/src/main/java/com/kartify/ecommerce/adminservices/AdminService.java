package com.kartify.ecommerce.adminservices;

import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.*;
import com.kartify.ecommerce.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class AdminService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PaymentRepository paymentRepository;

    public AdminService(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            PaymentRepository paymentRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.paymentRepository = paymentRepository;
    }

    public Map<String, Object> getAnalytics() {
        List<Order> allOrders = orderRepository.findAllByOrderByCreatedAtDesc();
        List<Product> activeProducts = productRepository.findByActiveTrueOrderByProductIdDesc();
        List<User> allUsers = userRepository.findAll();
        List<Payment> allPayments = paymentRepository.findAllByOrderByCreatedAtDesc();

        Map<Integer, Product> productMap = new HashMap<>();
        for (Product p : productRepository.findAll()) {
            productMap.put(p.getProductId(), p);
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;
        int activeOrders = 0;
        int deliveredOrders = 0;
        int cancelledOrders = 0;
        int returnedOrders = 0;
        int productsSold = 0;

        Map<String, Integer> statusCounts = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            statusCounts.put(s.name(), 0);
        }

        Map<String, BigDecimal> paymentRevenue = new LinkedHashMap<>();
        Map<String, Integer> paymentCounts = new LinkedHashMap<>();
        for (PaymentMethod pm : PaymentMethod.values()) {
            paymentRevenue.put(pm.name(), BigDecimal.ZERO);
            paymentCounts.put(pm.name(), 0);
        }

        Map<Integer, BigDecimal> productRevMap = new HashMap<>();
        Map<Integer, Integer> productQtyMap = new HashMap<>();
        Map<Integer, String> productNameFallback = new HashMap<>();
        Map<String, BigDecimal> categoryRevMap = new LinkedHashMap<>();
        Map<String, Integer> categoryQtyMap = new LinkedHashMap<>();

        for (Category c : categoryRepository.findAllByOrderByCategoryNameAsc()) {
            categoryRevMap.put(c.getCategoryName(), BigDecimal.ZERO);
            categoryQtyMap.put(c.getCategoryName(), 0);
        }

        List<Order> validOrders = new ArrayList<>();
        for (Order o : allOrders) {
            if (o.getStatus() == OrderTransactionStatus.FAILED || o.getOrderStatus() == OrderStatus.CANCELLED) {
                cancelledOrders++;
                statusCounts.put("CANCELLED", statusCounts.getOrDefault("CANCELLED", 0) + 1);
                continue;
            }
            if (o.getOrderStatus() == OrderStatus.RETURNED) {
                returnedOrders++;
                statusCounts.put("RETURNED", statusCounts.getOrDefault("RETURNED", 0) + 1);
                continue;
            }
            validOrders.add(o);
            totalRevenue = totalRevenue.add(o.getTotalAmount());
            if (o.getOrderStatus() == OrderStatus.DELIVERED) {
                deliveredOrders++;
            } else {
                activeOrders++;
            }
            String stKey = o.getOrderStatus().name();
            statusCounts.put(stKey, statusCounts.getOrDefault(stKey, 0) + 1);

            if (o.getPaymentMethod() != null) {
                String pmKey = o.getPaymentMethod().name();
                paymentCounts.put(pmKey, paymentCounts.getOrDefault(pmKey, 0) + 1);
                paymentRevenue.put(pmKey, paymentRevenue.getOrDefault(pmKey, BigDecimal.ZERO).add(o.getTotalAmount()));
            }

            for (OrderItem oi : o.getItems()) {
                int qty = oi.getQuantity();
                BigDecimal lineRev = oi.getTotalPrice() != null ? oi.getTotalPrice() : BigDecimal.ZERO;
                productsSold += qty;

                Integer pid = oi.getProductId();
                if (pid != null) {
                    productQtyMap.put(pid, productQtyMap.getOrDefault(pid, 0) + qty);
                    productRevMap.put(pid, productRevMap.getOrDefault(pid, BigDecimal.ZERO).add(lineRev));
                    productNameFallback.putIfAbsent(pid, oi.getProductName());
                }

                Product prod = pid != null ? productMap.get(pid) : null;
                String catName = (prod != null && prod.getCategory() != null && !prod.getCategory().isBlank())
                        ? prod.getCategory()
                        : "Uncategorized";
                categoryQtyMap.put(catName, categoryQtyMap.getOrDefault(catName, 0) + qty);
                categoryRevMap.put(catName, categoryRevMap.getOrDefault(catName, BigDecimal.ZERO).add(lineRev));
            }
        }

        long customerCount = allUsers.stream().filter(u -> u.getRole() == UserRole.CUSTOMER).count();
        long lowStockCount = activeProducts.stream().filter(p -> p.getStock() <= 15).count();

        Map<String, Integer> categoryCounts = new LinkedHashMap<>();
        for (Category c : categoryRepository.findAllByOrderByCategoryNameAsc()) {
            categoryCounts.put(c.getCategoryName(), 0);
        }
        for (Product p : activeProducts) {
            String cat = p.getCategory();
            categoryCounts.put(cat, categoryCounts.getOrDefault(cat, 0) + 1);
        }

        List<Map<String, Object>> categorySummary = categoryCounts.entrySet().stream()
                .map(e -> Map.<String, Object>of(
                        "category", e.getKey(),
                        "productCount", e.getValue(),
                        "unitsSold", categoryQtyMap.getOrDefault(e.getKey(), 0),
                        "revenue", categoryRevMap.getOrDefault(e.getKey(), BigDecimal.ZERO)
                ))
                .toList();

        final BigDecimal finalTotalRevenue = totalRevenue;
        BigDecimal totalRevSafe = finalTotalRevenue.compareTo(BigDecimal.ZERO) > 0 ? finalTotalRevenue : BigDecimal.ONE;
        List<Map<String, Object>> categoryPerformance = categoryRevMap.entrySet().stream()
                .map(e -> {
                    BigDecimal rev = e.getValue();
                    int pct = rev.multiply(BigDecimal.valueOf(100))
                            .divide(totalRevSafe, 0, RoundingMode.HALF_UP)
                            .intValue();
                    return Map.<String, Object>of(
                            "name", e.getKey(),
                            "revenue", rev,
                            "unitsSold", categoryQtyMap.getOrDefault(e.getKey(), 0),
                            "value", finalTotalRevenue.compareTo(BigDecimal.ZERO) > 0 ? pct : 0
                    );
                })
                .toList();

        List<Map<String, Object>> topProducts = productRevMap.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(6)
                .map(e -> {
                    Integer pid = e.getKey();
                    Product p = productMap.get(pid);
                    return Map.<String, Object>of(
                            "id", pid,
                            "name", p != null ? p.getName() : productNameFallback.getOrDefault(pid, "Product #" + pid),
                            "category", p != null ? p.getCategory() : "Catalog",
                            "image", p != null && p.getImageUrl() != null ? p.getImageUrl() : "",
                            "sold", productQtyMap.getOrDefault(pid, 0),
                            "revenue", e.getValue(),
                            "stock", p != null ? p.getStock() : 0
                    );
                })
                .toList();

        List<Map<String, Object>> paymentSummary = paymentCounts.entrySet().stream()
                .map(e -> Map.<String, Object>of(
                        "method", e.getKey(),
                        "count", e.getValue(),
                        "revenue", paymentRevenue.getOrDefault(e.getKey(), BigDecimal.ZERO)))
                .toList();

        long paySuccess = allPayments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.SUCCESS || p.getStatus() == PaymentStatus.PAID)
                .count();
        long payPending = allPayments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.PENDING || p.getStatus() == PaymentStatus.PENDING_COD)
                .count();
        long payFailed = allPayments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.FAILED)
                .count();

        Map<String, Object> paymentAnalytics = Map.of(
                "successful", paySuccess,
                "pending", payPending,
                "failed", payFailed,
                "total", allPayments.size(),
                "series", List.of(
                        Map.of("name", "Paid / Success", "value", paySuccess),
                        Map.of("name", "Pending / COD", "value", payPending),
                        Map.of("name", "Failed", "value", payFailed)
                )
        );

        Map<String, Object> revenueByPeriod = buildRevenueByPeriod(validOrders);
        Map<String, Object> salesByPeriod = buildSalesByPeriod(validOrders);
        Map<String, Object> userGrowth = buildUserGrowth(allUsers, validOrders);

        return Map.ofEntries(
                Map.entry("totalRevenue", totalRevenue),
                Map.entry("totalOrders", allOrders.size()),
                Map.entry("activeOrders", activeOrders),
                Map.entry("deliveredOrders", deliveredOrders),
                Map.entry("cancelledOrders", cancelledOrders),
                Map.entry("returnedOrders", returnedOrders),
                Map.entry("productsSold", productsSold),
                Map.entry("totalProducts", activeProducts.size()),
                Map.entry("lowStockCount", lowStockCount),
                Map.entry("totalUsers", allUsers.size()),
                Map.entry("totalCustomers", customerCount),
                Map.entry("categorySummary", categorySummary),
                Map.entry("categoryPerformance", categoryPerformance),
                Map.entry("topProducts", topProducts),
                Map.entry("statusBreakdown", statusCounts),
                Map.entry("paymentSummary", paymentSummary),
                Map.entry("paymentAnalytics", paymentAnalytics),
                Map.entry("revenueByPeriod", revenueByPeriod),
                Map.entry("salesByPeriod", salesByPeriod),
                Map.entry("userGrowth", userGrowth)
        );
    }

    private Map<String, Object> buildRevenueByPeriod(List<Order> validOrders) {
        LocalDate today = LocalDate.now();
        // Today (4-hour buckets)
        List<Map<String, Object>> todaySeries = new ArrayList<>();
        BigDecimal todayRev = BigDecimal.ZERO;
        int todayCount = 0;
        int[] hourStarts = {0, 6, 10, 14, 18, 21};
        String[] hourLabels = {"12 AM", "06 AM", "10 AM", "02 PM", "06 PM", "09 PM"};
        for (int i = 0; i < hourStarts.length; i++) {
            int startH = hourStarts[i];
            int endH = (i + 1 < hourStarts.length) ? hourStarts[i + 1] : 24;
            BigDecimal bucketRev = BigDecimal.ZERO;
            int bucketOrders = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(today)) {
                    int h = o.getCreatedAt().getHour();
                    if (h >= startH && h < endH) {
                        bucketRev = bucketRev.add(o.getTotalAmount());
                        bucketOrders++;
                    }
                }
            }
            todayRev = todayRev.add(bucketRev);
            todayCount += bucketOrders;
            todaySeries.add(Map.of("label", hourLabels[i], "revenue", bucketRev, "orders", bucketOrders));
        }

        // 7 Days
        List<Map<String, Object>> weekSeries = new ArrayList<>();
        BigDecimal weekRev = BigDecimal.ZERO;
        int weekCount = 0;
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            BigDecimal dayRev = BigDecimal.ZERO;
            int dayCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(d)) {
                    dayRev = dayRev.add(o.getTotalAmount());
                    dayCount++;
                }
            }
            weekRev = weekRev.add(dayRev);
            weekCount += dayCount;
            String label = d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + d.getDayOfMonth();
            weekSeries.add(Map.of("label", label, "revenue", dayRev, "orders", dayCount));
        }

        // 30 Days (4 weeks)
        List<Map<String, Object>> monthSeries = new ArrayList<>();
        BigDecimal monthRev = BigDecimal.ZERO;
        int monthCount = 0;
        for (int w = 0; w < 4; w++) {
            LocalDate endD = today.minusDays(w * 7L);
            LocalDate startD = endD.minusDays(6);
            BigDecimal wRev = BigDecimal.ZERO;
            int wCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null) {
                    LocalDate od = o.getCreatedAt().toLocalDate();
                    if (!od.isBefore(startD) && !od.isAfter(endD)) {
                        wRev = wRev.add(o.getTotalAmount());
                        wCount++;
                    }
                }
            }
            monthRev = monthRev.add(wRev);
            monthCount += wCount;
            monthSeries.add(0, Map.of("label", "Wk " + (4 - w), "revenue", wRev, "orders", wCount));
        }

        // This Year (12 months)
        List<Map<String, Object>> yearSeries = new ArrayList<>();
        BigDecimal yearRev = BigDecimal.ZERO;
        int yearCount = 0;
        int currentYear = today.getYear();
        for (int m = 1; m <= 12; m++) {
            BigDecimal mRev = BigDecimal.ZERO;
            int mCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null
                        && o.getCreatedAt().getYear() == currentYear
                        && o.getCreatedAt().getMonthValue() == m) {
                    mRev = mRev.add(o.getTotalAmount());
                    mCount++;
                }
            }
            yearRev = yearRev.add(mRev);
            yearCount += mCount;
            String mLabel = Month.of(m).getDisplayName(TextStyle.SHORT, Locale.ENGLISH);
            yearSeries.add(Map.of("label", mLabel, "revenue", mRev, "orders", mCount));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("Today", buildPeriodBucket(todayRev, todayCount, todaySeries));
        result.put("7 Days", buildPeriodBucket(weekRev, weekCount, weekSeries));
        result.put("30 Days", buildPeriodBucket(monthRev, monthCount, monthSeries));
        result.put("This Year", buildPeriodBucket(yearRev, yearCount, yearSeries));
        return result;
    }

    private Map<String, Object> buildPeriodBucket(BigDecimal rev, int count, List<Map<String, Object>> series) {
        long aov = count > 0 ? rev.divide(BigDecimal.valueOf(count), 0, RoundingMode.HALF_UP).longValue() : 0L;
        return Map.of(
                "summary", Map.of(
                        "revenue", rev,
                        "ordersCount", count,
                        "avgOrderValue", aov,
                        "growth", count > 0 ? "Live DB" : "0%",
                        "positive", true
                ),
                "series", series
        );
    }

    private Map<String, Object> buildSalesByPeriod(List<Order> validOrders) {
        LocalDate today = LocalDate.now();

        // Daily (last 7 days orders & units)
        List<Map<String, Object>> dailySeries = new ArrayList<>();
        int dailyOrders = 0;
        int dailyUnits = 0;
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            int oCount = 0;
            int uCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(d)) {
                    oCount++;
                    uCount += o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
                }
            }
            dailyOrders += oCount;
            dailyUnits += uCount;
            dailySeries.add(Map.of(
                    "label", d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + d.getDayOfMonth(),
                    "orders", oCount,
                    "units", uCount
            ));
        }

        // Monthly (last 6 months)
        List<Map<String, Object>> monthlySeries = new ArrayList<>();
        int monthlyOrders = 0;
        int monthlyUnits = 0;
        for (int i = 5; i >= 0; i--) {
            LocalDate monthRef = today.minusMonths(i);
            int y = monthRef.getYear();
            int m = monthRef.getMonthValue();
            int oCount = 0;
            int uCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().getYear() == y && o.getCreatedAt().getMonthValue() == m) {
                    oCount++;
                    uCount += o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
                }
            }
            monthlyOrders += oCount;
            monthlyUnits += uCount;
            monthlySeries.add(Map.of(
                    "label", Month.of(m).getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "orders", oCount,
                    "units", uCount
            ));
        }

        // Yearly
        int currentYear = today.getYear();
        List<Map<String, Object>> yearlySeries = new ArrayList<>();
        int yearlyOrders = 0;
        int yearlyUnits = 0;
        for (int y = currentYear - 2; y <= currentYear; y++) {
            int oCount = 0;
            int uCount = 0;
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().getYear() == y) {
                    oCount++;
                    uCount += o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
                }
            }
            yearlyOrders += oCount;
            yearlyUnits += uCount;
            yearlySeries.add(Map.of("label", String.valueOf(y), "orders", oCount, "units", uCount));
        }

        return Map.of(
                "Daily", Map.of("summary", Map.of("totalOrders", dailyOrders, "unitsSold", dailyUnits), "series", dailySeries),
                "Monthly", Map.of("summary", Map.of("totalOrders", monthlyOrders, "unitsSold", monthlyUnits), "series", monthlySeries),
                "Yearly", Map.of("summary", Map.of("totalOrders", yearlyOrders, "unitsSold", yearlyUnits), "series", yearlySeries)
        );
    }

    private Map<String, Object> buildUserGrowth(List<User> allUsers, List<Order> validOrders) {
        LocalDate today = LocalDate.now();
        List<Map<String, Object>> series = new ArrayList<>();
        int newUsersThisMonth = 0;
        Set<Integer> activeCustomerIds = validOrders.stream()
                .filter(o -> o.getUser() != null)
                .map(o -> o.getUser().getUserId())
                .collect(java.util.stream.Collectors.toSet());

        for (int i = 5; i >= 0; i--) {
            LocalDate ref = today.minusMonths(i);
            int y = ref.getYear();
            int m = ref.getMonthValue();
            int regCount = 0;
            int buyerCount = 0;
            Set<Integer> buyersInMonth = new HashSet<>();

            for (User u : allUsers) {
                if (u.getCreatedAt() != null && u.getCreatedAt().getYear() == y && u.getCreatedAt().getMonthValue() == m) {
                    regCount++;
                }
            }
            for (Order o : validOrders) {
                if (o.getCreatedAt() != null && o.getUser() != null
                        && o.getCreatedAt().getYear() == y && o.getCreatedAt().getMonthValue() == m) {
                    buyersInMonth.add(o.getUser().getUserId());
                }
            }
            buyerCount = buyersInMonth.size();
            if (i == 0) {
                newUsersThisMonth = regCount;
            }
            series.add(Map.of(
                    "label", Month.of(m).getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "users", regCount,
                    "activeBuyers", buyerCount
            ));
        }

        return Map.of(
                "totalUsers", allUsers.size(),
                "newUsersThisMonth", newUsersThisMonth,
                "activeUsers", activeCustomerIds.size(),
                "series", series
        );
    }

    public List<Map<String, Object>> getCustomersOverview() {
        List<User> users = userRepository.findAll();
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();

        Map<Integer, Integer> orderCountByUser = new HashMap<>();
        Map<Integer, BigDecimal> spendByUser = new HashMap<>();

        for (Order o : orders) {
            if (o.getUser() == null || o.getStatus() == OrderTransactionStatus.FAILED) continue;
            Integer uid = o.getUser().getUserId();
            orderCountByUser.put(uid, orderCountByUser.getOrDefault(uid, 0) + 1);
            spendByUser.put(uid, spendByUser.getOrDefault(uid, BigDecimal.ZERO).add(o.getTotalAmount()));
        }

        return users.stream()
                .sorted(Comparator.comparing(User::getUserId).reversed())
                .map(u -> Map.<String, Object>of(
                        "userId", u.getUserId(),
                        "username", u.getUsername(),
                        "fullName", u.getFullName(),
                        "email", u.getEmail(),
                        "phone", u.getPhone(),
                        "role", u.getRole().name(),
                        "createdAt", u.getCreatedAt().toString(),
                        "orderCount", orderCountByUser.getOrDefault(u.getUserId(), 0),
                        "totalSpent", spendByUser.getOrDefault(u.getUserId(), BigDecimal.ZERO)
                ))
                .toList();
    }

    @Transactional
    public Category createCategory(String categoryName) {
        if (categoryName == null || categoryName.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Category name is required.");
        }
        String clean = categoryName.trim();
        if (categoryRepository.findByCategoryNameIgnoreCase(clean).isPresent()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Category already exists.");
        }
        Category c = new Category();
        c.setCategoryName(clean);
        return categoryRepository.save(c);
    }

    @Transactional
    public ProductResponse deactivateProduct(Integer productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
        product.setActive(false);
        product.setUpdatedAt(LocalDateTime.now());
        return ProductResponse.from(productRepository.save(product));
    }
}
