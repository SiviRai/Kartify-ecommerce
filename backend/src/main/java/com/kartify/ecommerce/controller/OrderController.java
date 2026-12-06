package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.OrderResponse;
import com.kartify.ecommerce.dto.OrderSummaryStatsResponse;
import com.kartify.ecommerce.dto.OrderTrackingResponse;
import com.kartify.ecommerce.dto.PaymentResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.Order;
import com.kartify.ecommerce.model.PaymentMethod;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.OrderService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public OrderResponse placeOrder(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        if (body.get("addressId") == null || body.get("paymentMethod") == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Delivery address and payment method are required.");
        }
        Integer addressId = Integer.parseInt(body.get("addressId").toString());
        PaymentMethod method;
        try {
            method = PaymentMethod.valueOf(body.get("paymentMethod").toString().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported payment method.");
        }

        String paymentDetails = body.get("paymentDetails") != null ? body.get("paymentDetails").toString() : "";
        Integer buyNowProductId = body.get("buyNowProductId") != null
                ? Integer.parseInt(body.get("buyNowProductId").toString())
                : null;
        Integer buyNowQty = body.get("buyNowQuantity") != null
                ? Integer.parseInt(body.get("buyNowQuantity").toString())
                : null;
        String couponCode = body.get("couponCode") != null ? body.get("couponCode").toString() : null;
        boolean useSuperCoins = body.get("useSuperCoins") != null
                && Boolean.parseBoolean(body.get("useSuperCoins").toString());

        Order saved = orderService.placeOrder(
                user, addressId, method, paymentDetails, buyNowProductId, buyNowQty, couponCode, useSuperCoins);
        return OrderResponse.from(saved);
    }

    @GetMapping
    public List<OrderResponse> getMyOrders(
            HttpServletRequest request,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.getUserOrders(user, status, q);
    }

    @GetMapping("/summary")
    public OrderSummaryStatsResponse getOrderSummary(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.getUserOrderSummary(user);
    }

    @GetMapping("/{id}")
    public OrderResponse getOrderDetails(HttpServletRequest request, @PathVariable String id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.getUserOrderResponse(user, id);
    }

    @GetMapping("/{id}/tracking")
    public OrderTrackingResponse getOrderTracking(HttpServletRequest request, @PathVariable String id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.getUserOrderTracking(user, id);
    }

    @PostMapping("/{id}/cancel/request-otp")
    public Map<String, Object> requestCancelOtp(HttpServletRequest request, @PathVariable String id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.requestCancelOtp(user, id);
    }

    @PostMapping("/{id}/cancel")
    public OrderResponse cancelOrder(
            HttpServletRequest request,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        String reason = body != null ? body.get("reason") : null;
        String otp = body != null ? body.get("otp") : null;
        return orderService.cancelOrder(user, id, reason, otp);
    }

    @PostMapping("/{id}/return")
    public OrderResponse returnOrder(
            HttpServletRequest request,
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        String reason = body != null ? body.get("reason") : null;
        return orderService.returnOrder(user, id, reason);
    }

    @GetMapping("/payments/history")
    public List<PaymentResponse> getPaymentHistory(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return orderService.getUserPayments(user).stream()
                .map(PaymentResponse::from)
                .toList();
    }
}
