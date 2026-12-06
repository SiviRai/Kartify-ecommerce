package com.kartify.ecommerce.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kartify.ecommerce.dto.*;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.*;
import com.kartify.ecommerce.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    private final CartService cartService;
    private final OrderService orderService;
    private final RazorpayClientService razorpayClientService;
    private final PaymentRepository paymentRepository;
    private final DeliveryAddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final CouponAndWalletService couponAndWalletService;
    private final UserRepository userRepository;

    public PaymentService(
            CartService cartService,
            OrderService orderService,
            RazorpayClientService razorpayClientService,
            PaymentRepository paymentRepository,
            DeliveryAddressRepository addressRepository,
            ProductRepository productRepository,
            CouponAndWalletService couponAndWalletService,
            UserRepository userRepository) {
        this.cartService = cartService;
        this.orderService = orderService;
        this.razorpayClientService = razorpayClientService;
        this.paymentRepository = paymentRepository;
        this.addressRepository = addressRepository;
        this.productRepository = productRepository;
        this.couponAndWalletService = couponAndWalletService;
        this.userRepository = userRepository;
    }

    public CreatePaymentOrderResponse createRazorpayOrder(User user, CreatePaymentOrderRequest req) {
        if (req == null || req.addressId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please select a valid delivery address.");
        }

        addressRepository.findByIdAndUserUserId(req.addressId(), user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Delivery address not found."));

        PaymentMethod method = resolveOnlineMethod(req.paymentMethod());

        // Calculate payable amount exclusively on the backend
        BigDecimal totalAmount = calculateBackendPayableAmount(
                user,
                req.buyNowProductId(),
                req.buyNowQuantity(),
                req.couponCode(),
                Boolean.TRUE.equals(req.useSuperCoins())
        );
        if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payable amount must be greater than zero.");
        }

        long amountInPaise = totalAmount.multiply(BigDecimal.valueOf(100)).longValueExact();
        String receipt = "rcpt_" + user.getUserId() + "_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);

        Map<String, String> notes = new LinkedHashMap<>();
        notes.put("userId", String.valueOf(user.getUserId()));
        notes.put("checkoutType", req.buyNowProductId() != null ? "BUY_NOW" : "CART");

        JsonNode rzpOrder = razorpayClientService.createRazorpayOrder(amountInPaise, receipt, notes);
        String razorpayOrderId = rzpOrder.path("id").asText();

        Payment payment = new Payment();
        payment.setOrder(null);
        payment.setUserId(user.getUserId());
        payment.setPaymentMethod(method);
        payment.setPaymentDetailsMasked("Razorpay Checkout (" + method.getLabel() + ")");
        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setTransactionId(razorpayOrderId);
        payment.setCurrency(razorpayClientService.getCurrency());
        payment.setAmount(totalAmount);
        payment.setStatus(PaymentStatus.PENDING);

        Payment saved = paymentRepository.save(payment);

        return new CreatePaymentOrderResponse(
                saved.getId(),
                razorpayOrderId,
                razorpayClientService.getPublicKeyId(),
                amountInPaise,
                totalAmount,
                saved.getCurrency(),
                receipt,
                saved.getStatus().name(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone()
        );
    }

    public VerifyPaymentResponse verifyAndCompletePayment(User user, VerifyPaymentRequest req) {
        if (req == null
                || isBlank(req.razorpayOrderId())
                || isBlank(req.razorpayPaymentId())
                || isBlank(req.razorpaySignature())
                || req.addressId() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Incomplete Razorpay verification payload.");
        }

        Payment payment = paymentRepository.findByRazorpayOrderId(req.razorpayOrderId().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment record not found for Razorpay order."));

        if (!payment.getUserId().equals(user.getUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not authorized to verify this payment.");
        }

        if (payment.getStatus() == PaymentStatus.SUCCESS && payment.getOrder() != null) {
            return new VerifyPaymentResponse(
                    true,
                    "Payment already verified.",
                    PaymentResponse.from(payment),
                    OrderResponse.from(payment.getOrder()),
                    cartService.getCartCount(user)
            );
        }

        boolean validSignature = razorpayClientService.verifyPaymentSignature(
                req.razorpayOrderId(),
                req.razorpayPaymentId(),
                req.razorpaySignature()
        );

        if (!validSignature) {
            payment.setRazorpayPaymentId(req.razorpayPaymentId().trim());
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Razorpay signature verification failed");
            payment.setUpdatedAt(LocalDateTime.now());
            paymentRepository.save(payment);
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Payment verification failed: invalid Razorpay signature. Your cart has been preserved."
            );
        }

        PaymentMethod method = resolveOnlineMethod(
                !isBlank(req.paymentMethod()) ? req.paymentMethod() : payment.getPaymentMethod().name()
        );

        Order order = orderService.finalizeVerifiedOnlineOrder(
                user,
                payment,
                req.addressId(),
                method,
                req.razorpayPaymentId().trim(),
                req.buyNowProductId(),
                req.buyNowQuantity(),
                req.couponCode(),
                Boolean.TRUE.equals(req.useSuperCoins())
        );

        Payment updatedPayment = paymentRepository.findById(payment.getId()).orElse(payment);
        int remainingCartCount = cartService.getCartCount(user);

        return new VerifyPaymentResponse(
                true,
                "Payment verified and order placed successfully.",
                PaymentResponse.from(updatedPayment),
                OrderResponse.from(order),
                remainingCartCount
        );
    }

    public PaymentResponse markPaymentFailed(User user, PaymentFailureRequest req) {
        if (req == null || isBlank(req.razorpayOrderId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Razorpay Order ID is required.");
        }

        Payment payment = paymentRepository.findByRazorpayOrderId(req.razorpayOrderId().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment record not found."));

        if (!payment.getUserId().equals(user.getUserId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not authorized to update this payment.");
        }

        if (payment.getStatus() == PaymentStatus.SUCCESS) {
            return PaymentResponse.from(payment);
        }

        if (!isBlank(req.razorpayPaymentId())) {
            payment.setRazorpayPaymentId(req.razorpayPaymentId().trim());
        }
        String reason = !isBlank(req.reason())
                ? req.reason().trim()
                : "Payment failed or cancelled by customer";
        if (reason.length() > 250) {
            reason = reason.substring(0, 250);
        }
        payment.setStatus(PaymentStatus.FAILED);
        payment.setFailureReason(reason);
        payment.setUpdatedAt(LocalDateTime.now());

        // Cart is intentionally NOT cleared here so user can retry checkout
        return PaymentResponse.from(paymentRepository.save(payment));
    }

    public List<PaymentResponse> getUserPayments(User user) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(user.getUserId())
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    public PaymentResponse getPaymentById(User user, Integer paymentId) {
        Payment payment = paymentRepository.findByIdAndUserId(paymentId, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found."));
        return PaymentResponse.from(payment);
    }

    private BigDecimal calculateBackendPayableAmount(
            User user,
            Integer buyNowProductId,
            Integer buyNowQty,
            String couponCode,
            boolean useSuperCoins) {
        User freshUser = userRepository.findById(user.getUserId()).orElse(user);
        BigDecimal subtotal;
        BigDecimal deliveryFee;
        if (buyNowProductId != null) {
            int qty = (buyNowQty != null && buyNowQty > 0) ? buyNowQty : 1;
            Product product = productRepository.findById(buyNowProductId)
                    .filter(Product::isActive)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
            if (product.getStock() < qty) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient stock for " + product.getName());
            }
            subtotal = product.getPrice().multiply(BigDecimal.valueOf(qty));
            deliveryFee = CartService.calculateShipping(subtotal);
        } else {
            CartSummaryResponse cart = cartService.getCartSummary(user);
            if (cart.items() == null || cart.items().isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Your shopping cart is empty.");
            }
            for (CartItemResponse item : cart.items()) {
                if (item.quantity() > item.stock()) {
                    throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient stock for " + item.name());
                }
            }
            subtotal = cart.subtotal();
            deliveryFee = cart.shipping();
        }

        CouponAndWalletService.CouponQuote quote = couponAndWalletService.validateCoupon(couponCode, subtotal);
        BigDecimal afterCoupon = subtotal.add(deliveryFee).subtract(quote.discountAmount()).max(BigDecimal.ONE);
        int coinsUsed = useSuperCoins
                ? couponAndWalletService.calculateMaxRedeemableCoins(freshUser, subtotal, afterCoupon)
                : 0;
        return afterCoupon.subtract(BigDecimal.valueOf(coinsUsed)).max(BigDecimal.ONE);
    }

    private PaymentMethod resolveOnlineMethod(String raw) {
        if (isBlank(raw)) {
            return PaymentMethod.RAZORPAY;
        }
        try {
            PaymentMethod parsed = PaymentMethod.valueOf(raw.trim().toUpperCase());
            if (parsed == PaymentMethod.CASH_ON_DELIVERY) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Use /api/orders for Cash on Delivery orders.");
            }
            return parsed;
        } catch (IllegalArgumentException ex) {
            return PaymentMethod.RAZORPAY;
        }
    }

    private boolean isBlank(String val) {
        return val == null || val.isBlank();
    }
}
