package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.*;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.PaymentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public CreatePaymentOrderResponse createRazorpayOrder(
            HttpServletRequest request,
            @RequestBody CreatePaymentOrderRequest body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return paymentService.createRazorpayOrder(user, body);
    }

    @PostMapping("/verify")
    public VerifyPaymentResponse verifyPayment(
            HttpServletRequest request,
            @RequestBody VerifyPaymentRequest body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return paymentService.verifyAndCompletePayment(user, body);
    }

    @PostMapping("/fail")
    public PaymentResponse markPaymentFailed(
            HttpServletRequest request,
            @RequestBody PaymentFailureRequest body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return paymentService.markPaymentFailed(user, body);
    }

    @GetMapping("/history")
    public List<PaymentResponse> getPaymentHistory(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return paymentService.getUserPayments(user);
    }

    @GetMapping("/{id}")
    public PaymentResponse getPaymentDetails(HttpServletRequest request, @PathVariable Integer id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return paymentService.getPaymentById(user, id);
    }
}
