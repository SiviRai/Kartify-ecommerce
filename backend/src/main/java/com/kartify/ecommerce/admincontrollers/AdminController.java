package com.kartify.ecommerce.admincontrollers;

import com.kartify.ecommerce.adminservices.AdminProductService;
import com.kartify.ecommerce.adminservices.AdminService;
import com.kartify.ecommerce.dto.OrderResponse;
import com.kartify.ecommerce.dto.PaymentResponse;
import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.OrderStatus;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.repository.CategoryRepository;
import com.kartify.ecommerce.repository.PaymentRepository;
import com.kartify.ecommerce.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/admin", "/api/admin", "/api/seller"})
public class AdminController {

    private final OrderService orderService;
    private final AdminProductService adminProductService;
    private final AdminService adminService;
    private final PaymentRepository paymentRepository;
    private final CategoryRepository categoryRepository;

    public AdminController(
            OrderService orderService,
            AdminProductService adminProductService,
            AdminService adminService,
            PaymentRepository paymentRepository,
            CategoryRepository categoryRepository) {
        this.orderService = orderService;
        this.adminProductService = adminProductService;
        this.adminService = adminService;
        this.paymentRepository = paymentRepository;
        this.categoryRepository = categoryRepository;
    }

    @GetMapping("/analytics")
    public Map<String, Object> getAnalytics() {
        return adminService.getAnalytics();
    }

    @GetMapping("/users")
    public List<Map<String, Object>> getUsers() {
        return adminService.getCustomersOverview();
    }

    @GetMapping("/orders")
    public List<OrderResponse> getAllOrders() {
        return orderService.getAllOrdersForAdmin();
    }

    @PatchMapping("/orders/{orderId}/status")
    public OrderResponse updateOrderStatus(
            @PathVariable String orderId,
            @RequestBody(required = false) Map<String, String> body) {
        OrderStatus targetStatus = null;
        String note = null;
        String deliveryOtp = null;
        if (body != null) {
            if (body.get("status") != null && !body.get("status").isBlank()) {
                targetStatus = OrderStatus.valueOf(body.get("status").trim().toUpperCase());
            }
            note = body.get("note");
            deliveryOtp = body.get("deliveryOtp");
        }
        return orderService.updateOrderStatus(orderId, targetStatus, note, deliveryOtp);
    }

    @PostMapping("/orders/{orderId}/verify-delivery-otp")
    public OrderResponse verifyDeliveryOtp(
            @PathVariable String orderId,
            @RequestBody(required = false) Map<String, String> body) {
        String otp = body != null ? body.get("otp") : null;
        String note = body != null ? body.get("note") : null;
        return orderService.updateOrderStatus(orderId, OrderStatus.DELIVERED, note, otp);
    }

    @GetMapping("/payments")
    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(PaymentResponse::from)
                .toList();
    }

    @GetMapping("/products")
    public List<ProductResponse> getAdminProducts() {
        return adminProductService.listActiveProducts();
    }

    @PostMapping("/products")
    public ProductResponse createProduct(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User admin = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return adminProductService.addProduct(admin, body);
    }

    @PatchMapping("/products/{productId}")
    public ProductResponse updateProduct(@PathVariable Integer productId, @RequestBody Map<String, Object> body) {
        return adminProductService.updateProduct(productId, body);
    }

    @DeleteMapping("/products/{productId}")
    public Map<String, Object> deleteProduct(@PathVariable Integer productId) {
        return adminProductService.deleteProduct(productId);
    }

    @GetMapping("/categories")
    public List<Map<String, Object>> getCategories() {
        return categoryRepository.findAllByOrderByCategoryNameAsc().stream()
                .map(c -> Map.<String, Object>of(
                        "categoryId", c.getCategoryId(),
                        "categoryName", c.getCategoryName()
                ))
                .toList();
    }

    @PostMapping("/categories")
    public Map<String, Object> createCategory(@RequestBody Map<String, String> body) {
        var created = adminService.createCategory(body.get("categoryName"));
        return Map.of("categoryId", created.getCategoryId(), "categoryName", created.getCategoryName());
    }
}
