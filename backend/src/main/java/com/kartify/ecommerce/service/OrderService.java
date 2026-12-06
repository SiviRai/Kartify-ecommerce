package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.OrderResponse;
import com.kartify.ecommerce.dto.OrderSummaryStatsResponse;
import com.kartify.ecommerce.dto.OrderTrackingEventResponse;
import com.kartify.ecommerce.dto.OrderTrackingResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.*;
import com.kartify.ecommerce.repository.*;
import com.kartify.ecommerce.security.PasswordUtil;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final SecureRandom OTP_RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final CartItemRepository cartItemRepository;
    private final DeliveryAddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;
    private final CouponAndWalletService couponAndWalletService;
    private final UserRepository userRepository;

    public OrderService(
            OrderRepository orderRepository,
            CartItemRepository cartItemRepository,
            DeliveryAddressRepository addressRepository,
            ProductRepository productRepository,
            PaymentRepository paymentRepository,
            NotificationService notificationService,
            EmailService emailService,
            CouponAndWalletService couponAndWalletService,
            UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.cartItemRepository = cartItemRepository;
        this.addressRepository = addressRepository;
        this.productRepository = productRepository;
        this.paymentRepository = paymentRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
        this.couponAndWalletService = couponAndWalletService;
        this.userRepository = userRepository;
    }

    @Transactional
    public Order placeOrder(
            User user,
            Integer addressId,
            PaymentMethod paymentMethod,
            String paymentDetails,
            Integer buyNowProductId,
            Integer buyNowQty) {
        return placeOrder(user, addressId, paymentMethod, paymentDetails, buyNowProductId, buyNowQty, null, false);
    }

    @Transactional
    public Order placeOrder(
            User user,
            Integer addressId,
            PaymentMethod paymentMethod,
            String paymentDetails,
            Integer buyNowProductId,
            Integer buyNowQty,
            String couponCode,
            boolean useSuperCoins) {

        if (paymentMethod != PaymentMethod.CASH_ON_DELIVERY) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Online payments must be initialized and verified through Razorpay Checkout."
            );
        }

        OrderCreationResult result = createOrderInternal(
                user,
                addressId,
                paymentMethod,
                PaymentStatus.PENDING_COD,
                OrderTransactionStatus.PENDING,
                null,
                null,
                buyNowProductId,
                buyNowQty,
                couponCode,
                useSuperCoins
        );

        Payment payment = new Payment();
        payment.setOrder(result.order());
        payment.setUserId(user.getUserId());
        payment.setPaymentMethod(paymentMethod);
        payment.setPaymentDetailsMasked("Pay Cash / UPI on Delivery");
        payment.setTransactionId(result.order().getTransactionId());
        payment.setCurrency("INR");
        payment.setAmount(result.order().getTotalAmount());
        payment.setStatus(PaymentStatus.PENDING_COD);
        paymentRepository.save(payment);

        if (result.clearCart()) {
            cartItemRepository.deleteByUserUserId(user.getUserId());
        }

        Order placed = result.order();
        sendOrderPlacedNotifications(user, placed, "Cash on Delivery");
        return placed;
    }

    @Transactional
    public Order finalizeVerifiedOnlineOrder(
            User user,
            Payment payment,
            Integer addressId,
            PaymentMethod paymentMethod,
            String razorpayPaymentId,
            Integer buyNowProductId,
            Integer buyNowQty) {
        return finalizeVerifiedOnlineOrder(
                user, payment, addressId, paymentMethod, razorpayPaymentId, buyNowProductId, buyNowQty, null, false);
    }

    @Transactional
    public Order finalizeVerifiedOnlineOrder(
            User user,
            Payment payment,
            Integer addressId,
            PaymentMethod paymentMethod,
            String razorpayPaymentId,
            Integer buyNowProductId,
            Integer buyNowQty,
            String couponCode,
            boolean useSuperCoins) {

        OrderCreationResult result = createOrderInternal(
                user,
                addressId,
                paymentMethod,
                PaymentStatus.SUCCESS,
                OrderTransactionStatus.SUCCESS,
                razorpayPaymentId,
                razorpayPaymentId,
                buyNowProductId,
                buyNowQty,
                couponCode,
                useSuperCoins
        );

        Order savedOrder = result.order();

        if (savedOrder.getTotalAmount().compareTo(payment.getAmount()) != 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Cart contents changed during checkout. Payment amount mismatch detected."
            );
        }

        payment.setOrder(savedOrder);
        payment.setPaymentMethod(paymentMethod);
        payment.setRazorpayPaymentId(razorpayPaymentId);
        payment.setTransactionId(razorpayPaymentId);
        payment.setPaymentDetailsMasked("Razorpay (" + paymentMethod.getLabel() + ")");
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setFailureReason(null);
        payment.setUpdatedAt(LocalDateTime.now());
        paymentRepository.save(payment);

        if (result.clearCart()) {
            cartItemRepository.deleteByUserUserId(user.getUserId());
        }

        sendOrderPlacedNotifications(user, savedOrder, paymentMethod.getLabel());
        return savedOrder;
    }

    private OrderCreationResult createOrderInternal(
            User user,
            Integer addressId,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            OrderTransactionStatus txStatus,
            String customPaymentId,
            String customTransactionId,
            Integer buyNowProductId,
            Integer buyNowQty,
            String couponCode,
            boolean useSuperCoins) {

        User freshUser = userRepository.findById(user.getUserId()).orElse(user);
        DeliveryAddress address = addressRepository.findByIdAndUserUserId(addressId, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Please select a valid delivery address."));

        List<OrderLineInput> lineInputs;
        boolean clearCart = false;

        if (buyNowProductId != null) {
            int qty = (buyNowQty != null && buyNowQty > 0) ? buyNowQty : 1;
            Product p = productRepository.findById(buyNowProductId)
                    .filter(Product::isActive)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
            lineInputs = List.of(new OrderLineInput(p, qty));
        } else {
            List<CartItem> cartItems = cartItemRepository.findByUserUserIdOrderByIdDesc(user.getUserId());
            if (cartItems.isEmpty()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Your shopping cart is empty.");
            }
            lineInputs = cartItems.stream()
                    .map(ci -> new OrderLineInput(ci.getProduct(), ci.getQuantity()))
                    .toList();
            clearCart = true;
        }

        BigDecimal mrpTotal = BigDecimal.ZERO;
        BigDecimal subtotal = BigDecimal.ZERO;

        Order order = new Order();
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        order.setOrderId("ORD" + datePart + suffix);
        order.setUser(user);
        order.setDeliveryName(address.getRecipientName());
        order.setDeliveryPhone(address.getPhone());
        order.setDeliveryAddressText(address.formatFullAddress());
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus(paymentStatus);
        order.setStatus(txStatus);
        order.setOrderStatus(OrderStatus.ORDER_CONFIRMED);

        for (OrderLineInput line : lineInputs) {
            Product product = line.product();
            int qty = line.quantity();
            if (product.getStock() < qty) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient stock for " + product.getName());
            }
            product.setStock(product.getStock() - qty);
            productRepository.save(product);

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(qty));
            mrpTotal = mrpTotal.add(product.getMrp().multiply(BigDecimal.valueOf(qty)));
            subtotal = subtotal.add(lineTotal);

            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProductId(product.getProductId());
            oi.setProductName(product.getName());
            oi.setProductImage(product.getImageUrl());
            oi.setPricePerUnit(product.getPrice());
            oi.setQuantity(qty);
            oi.setTotalPrice(lineTotal);
            order.getItems().add(oi);
        }

        BigDecimal discount = mrpTotal.subtract(subtotal).max(BigDecimal.ZERO);
        BigDecimal deliveryFee = CartService.calculateShipping(subtotal);
        CouponAndWalletService.CouponQuote couponQuote = couponAndWalletService.validateCoupon(couponCode, subtotal);
        BigDecimal afterCoupon = subtotal.add(deliveryFee).subtract(couponQuote.discountAmount()).max(BigDecimal.ONE);
        int coinsUsed = useSuperCoins
                ? couponAndWalletService.calculateMaxRedeemableCoins(freshUser, subtotal, afterCoupon)
                : 0;
        BigDecimal totalAmount = afterCoupon.subtract(BigDecimal.valueOf(coinsUsed)).max(BigDecimal.ONE);

        order.setSubtotal(subtotal);
        order.setDiscountAmount(discount);
        order.setDeliveryFee(deliveryFee);
        order.setCouponCode(couponQuote.code());
        order.setCouponDiscount(couponQuote.discountAmount());
        order.setCoinsUsed(coinsUsed);
        order.setTotalAmount(totalAmount);

        String paymentId = (customPaymentId != null && !customPaymentId.isBlank())
                ? customPaymentId
                : "PAY" + datePart + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String transactionId = (customTransactionId != null && !customTransactionId.isBlank())
                ? customTransactionId
                : "TXN" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        order.setPaymentId(paymentId);
        order.setTransactionId(transactionId);

        OrderTrackingEvent confirmedEvent = new OrderTrackingEvent();
        confirmedEvent.setOrder(order);
        confirmedEvent.setStatus(OrderStatus.ORDER_CONFIRMED);
        confirmedEvent.setTitle(OrderStatus.ORDER_CONFIRMED.getLabel());
        confirmedEvent.setDescription("Order placed via " + paymentMethod.getLabel() + " (Payment ID: " + paymentId + ").");
        confirmedEvent.setEventTime(LocalDateTime.now());
        order.getTrackingEvents().add(confirmedEvent);

        Order savedOrder = orderRepository.save(order);
        if (couponQuote.coupon() != null) {
            couponAndWalletService.recordCouponUsage(couponQuote.coupon());
        }
        if (coinsUsed > 0) {
            couponAndWalletService.deductCoinsForOrder(freshUser, savedOrder.getOrderId(), coinsUsed);
        }
        return new OrderCreationResult(savedOrder, clearCart);
    }

    public List<OrderResponse> getUserOrders(User user, String statusFilter, String searchQuery) {
        List<Order> baseOrders = orderRepository.findByUserUserIdOrderByCreatedAtDesc(user.getUserId());

        String trimmedFilter = statusFilter != null ? statusFilter.trim().toUpperCase() : "";
        boolean includeAll = "ALL".equals(trimmedFilter);
        OrderStatus targetStatus = null;

        if (!trimmedFilter.isEmpty() && !"ALL".equals(trimmedFilter) && !"SUCCESS".equals(trimmedFilter)) {
            try {
                targetStatus = OrderStatus.valueOf(trimmedFilter);
            } catch (IllegalArgumentException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported order status filter: " + statusFilter);
            }
        }

        final boolean defaultSuccessOnly = trimmedFilter.isEmpty() || "SUCCESS".equals(trimmedFilter);
        final OrderStatus resolvedStatus = targetStatus;
        final String query = searchQuery != null ? searchQuery.trim().toLowerCase() : "";

        List<Order> filtered = baseOrders.stream()
                .filter(o -> {
                    if (defaultSuccessOnly) {
                        return o.getStatus() == OrderTransactionStatus.SUCCESS
                                && o.getOrderStatus() != OrderStatus.CANCELLED;
                    }
                    if (includeAll) {
                        return true;
                    }
                    return matchesStatus(o, resolvedStatus);
                })
                .filter(o -> matchesQuery(o, query))
                .toList();

        return toOrderResponses(filtered, true);
    }

    public Order getUserOrder(User user, String orderId) {
        return orderRepository.findByOrderIdAndUserUserId(orderId, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));
    }

    public OrderResponse getUserOrderResponse(User user, String orderId) {
        Order order = getUserOrder(user, orderId);
        return toOrderResponses(List.of(order), true).get(0);
    }

    private List<OrderResponse> toOrderResponses(List<Order> orders, boolean includeCustomerOtp) {
        if (orders.isEmpty()) {
            return List.of();
        }
        Set<Integer> productIds = orders.stream()
                .flatMap(o -> o.getItems().stream())
                .map(OrderItem::getProductId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Integer, Product> productMap = productIds.isEmpty()
                ? Map.of()
                : productRepository.findAllById(productIds).stream()
                        .collect(Collectors.toMap(Product::getProductId, Function.identity()));
        return orders.stream()
                .map(o -> OrderResponse.from(o, productMap, includeCustomerOtp))
                .toList();
    }

    public OrderTrackingResponse getUserOrderTracking(User user, String orderId) {
        Order order = getUserOrder(user, orderId);
        return new OrderTrackingResponse(
                order.getOrderId(),
                order.getOrderNumber(),
                order.getOrderStatus().name(),
                order.getPaymentStatus().name(),
                order.getDeliveryPartnerName(),
                order.getTrackingEvents().stream().map(OrderTrackingEventResponse::from).toList()
        );
    }

    public OrderSummaryStatsResponse getUserOrderSummary(User user) {
        List<Order> orders = orderRepository.findByUserUserIdOrderByCreatedAtDesc(user.getUserId());
        int active = 0;
        int delivered = 0;
        int cancelled = 0;
        int returned = 0;
        BigDecimal totalSpent = BigDecimal.ZERO;

        for (Order o : orders) {
            if (isOrderCancelled(o)) {
                cancelled++;
            } else if (o.getOrderStatus() == OrderStatus.RETURNED) {
                returned++;
            } else if (o.getOrderStatus() == OrderStatus.DELIVERED) {
                delivered++;
                totalSpent = totalSpent.add(o.getTotalAmount());
            } else {
                active++;
                totalSpent = totalSpent.add(o.getTotalAmount());
            }
        }

        return new OrderSummaryStatsResponse(
                orders.size(),
                active,
                delivered,
                cancelled,
                returned,
                totalSpent
        );
    }

    public List<Payment> getUserPayments(User user) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(user.getUserId());
    }

    public List<OrderResponse> getAllOrdersForAdmin() {
        return toOrderResponses(orderRepository.findAllByOrderByCreatedAtDesc(), false);
    }

    @Transactional
    public Map<String, Object> requestCancelOtp(User user, String orderId) {
        Order order = getUserOrder(user, orderId);
        if (isOrderCancelled(order)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order is already cancelled.");
        }
        if (order.getOrderStatus() == OrderStatus.RETURNED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Returned order cannot be cancelled.");
        }
        if (order.getOrderStatus() == OrderStatus.SHIPPED
                || order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                || order.getOrderStatus() == OrderStatus.DELIVERED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order cannot be cancelled after it has been shipped.");
        }

        String otp = generateSixDigitOtp();
        order.setCancelOtpHash(PasswordUtil.hashPassword(otp));
        order.setCancelOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
        order.setUpdatedAt(LocalDateTime.now());
        orderRepository.save(order);

        notificationService.notifyUser(
                user,
                "Cancel Order OTP — #" + order.getOrderNumber(),
                "Your OTP to cancel Order #" + order.getOrderNumber() + " is " + otp + ". Valid for 10 minutes.",
                "CANCEL_OTP",
                order.getOrderId(),
                otp
        );
        emailService.sendEmailIfConfigured(
                user.getEmail(),
                user.getFullName(),
                "Cancel Order OTP — #" + order.getOrderNumber(),
                "Confirm Order Cancellation",
                "Use the 6-digit OTP below to confirm cancellation of Order #" + order.getOrderNumber() + ".",
                otp
        );

        return Map.of(
                "sent", true,
                "orderId", order.getOrderId(),
                "expiresInMinutes", 10,
                "maskedDestination", maskEmail(user.getEmail()),
                "message", "6-digit Cancel OTP sent to your Notification Bell."
        );
    }

    @Transactional
    public OrderResponse cancelOrder(User user, String orderId, String reason, String otp) {
        Order order = getUserOrder(user, orderId);
        if (isOrderCancelled(order)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order is already cancelled.");
        }
        if (order.getOrderStatus() == OrderStatus.RETURNED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Returned order cannot be cancelled.");
        }
        if (order.getOrderStatus() == OrderStatus.SHIPPED
                || order.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                || order.getOrderStatus() == OrderStatus.DELIVERED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order cannot be cancelled after it has been shipped.");
        }

        if (otp == null || otp.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please enter the 6-digit Cancel OTP sent to your notifications.");
        }
        if (order.getCancelOtpHash() == null || order.getCancelOtpHash().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please click Send Cancel OTP first.");
        }
        if (order.getCancelOtpExpiresAt() == null || order.getCancelOtpExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cancel OTP has expired. Please request a new OTP.");
        }
        if (!PasswordUtil.matches(otp.trim(), order.getCancelOtpHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid Cancel OTP. Please check your notifications and try again.");
        }

        String cleanReason = (reason != null && !reason.isBlank())
                ? reason.trim()
                : "Cancelled by customer";
        if (cleanReason.length() > 250) {
            cleanReason = cleanReason.substring(0, 250);
        }

        order.setOrderStatus(OrderStatus.CANCELLED);
        order.setStatus(OrderTransactionStatus.FAILED);
        order.setReturnReason(cleanReason);
        order.setCancelOtpHash(null);
        order.setCancelOtpExpiresAt(null);
        order.setUpdatedAt(LocalDateTime.now());

        restoreOrderStock(order);
        if (order.getCoinsUsed() > 0 && order.getUser() != null) {
            couponAndWalletService.refundRedeemedCoins(order.getUser(), order.getOrderId(), order.getCoinsUsed(), "Order Cancelled");
        }

        boolean prepaid = order.getPaymentStatus() == PaymentStatus.PAID
                || order.getPaymentStatus() == PaymentStatus.SUCCESS;
        OrderTrackingEvent cancelEvent = new OrderTrackingEvent();
        cancelEvent.setOrder(order);
        cancelEvent.setStatus(OrderStatus.CANCELLED);
        cancelEvent.setTitle("Order Cancelled");
        cancelEvent.setDescription(
                cleanReason + " (OTP Verified). Stock restored" + (prepaid ? " and refund initiated." : ".")
        );
        cancelEvent.setEventTime(LocalDateTime.now());
        order.getTrackingEvents().add(cancelEvent);

        Order saved = orderRepository.save(order);

        notificationService.notifyUser(
                user,
                "Order Cancelled — #" + saved.getOrderNumber(),
                "Order #" + saved.getOrderNumber() + " has been cancelled via OTP verification."
                        + (prepaid ? " Refund initiated to original payment method." : ""),
                "ORDER_CANCELLED",
                saved.getOrderId(),
                null
        );
        notificationService.notifyAdmins(
                "Order Cancelled by Customer",
                user.getFullName() + " cancelled Order #" + saved.getOrderNumber() + " (" + cleanReason + ").",
                "ADMIN_ALERT",
                saved.getOrderId()
        );

        return toOrderResponses(List.of(saved), true).get(0);
    }

    @Transactional
    public OrderResponse returnOrder(User user, String orderId, String reason) {
        Order order = getUserOrder(user, orderId);
        if (isOrderCancelled(order)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cancelled order cannot be returned.");
        }
        if (order.getOrderStatus() == OrderStatus.RETURNED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Order is already marked as returned.");
        }
        if (order.getOrderStatus() != OrderStatus.DELIVERED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only delivered orders can be returned.");
        }

        String cleanReason = (reason != null && !reason.isBlank())
                ? reason.trim()
                : "Customer requested return";
        if (cleanReason.length() > 250) {
            cleanReason = cleanReason.substring(0, 250);
        }

        order.setOrderStatus(OrderStatus.RETURNED);
        order.setReturnReason(cleanReason);
        order.setUpdatedAt(LocalDateTime.now());

        restoreOrderStock(order);
        if (order.getCoinsUsed() > 0 && order.getUser() != null) {
            couponAndWalletService.refundRedeemedCoins(order.getUser(), order.getOrderId(), order.getCoinsUsed(), "Order Returned");
        }

        OrderTrackingEvent returnEvent = new OrderTrackingEvent();
        returnEvent.setOrder(order);
        returnEvent.setStatus(OrderStatus.RETURNED);
        returnEvent.setTitle("Order Returned");
        returnEvent.setDescription(cleanReason + ". Item stock restored and refund initiated.");
        returnEvent.setEventTime(LocalDateTime.now());
        order.getTrackingEvents().add(returnEvent);

        Order saved = orderRepository.save(order);
        notificationService.notifyUser(
                user,
                "Return Initiated — #" + saved.getOrderNumber(),
                "Return request confirmed for Order #" + saved.getOrderNumber() + ". Stock restored and refund initiated.",
                "ORDER_RETURNED",
                saved.getOrderId(),
                null
        );
        notificationService.notifyAdmins(
                "Order Return Requested",
                user.getFullName() + " requested a return for Order #" + saved.getOrderNumber() + ".",
                "ADMIN_ALERT",
                saved.getOrderId()
        );
        return toOrderResponses(List.of(saved), true).get(0);
    }

    @Transactional
    public OrderResponse updateOrderStatus(String orderId, OrderStatus nextStatus, String note, String deliveryOtp) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found."));

        final OrderStatus resolvedStatus = (nextStatus != null)
                ? nextStatus
                : order.getOrderStatus().nextStatus();

        String generatedDeliveryOtp = null;

        if (resolvedStatus == OrderStatus.OUT_FOR_DELIVERY) {
            generatedDeliveryOtp = generateSixDigitOtp();
            order.setDeliveryOtpHash(PasswordUtil.hashPassword(generatedDeliveryOtp));
            order.setDeliveryOtpCode(generatedDeliveryOtp);
            order.setDeliveryOtpExpiresAt(LocalDateTime.now().plusHours(48));
            order.setDeliveryOtpVerified(false);
        } else if (resolvedStatus == OrderStatus.DELIVERED) {
            if (order.getDeliveryOtpHash() == null || order.getDeliveryOtpHash().isBlank()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Move order to Out For Delivery first so a 6-digit Delivery OTP is sent to the customer."
                );
            }
            if (deliveryOtp == null || deliveryOtp.isBlank()) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "6-digit Delivery OTP from customer is required to mark order as Delivered."
                );
            }
            if (order.getDeliveryOtpExpiresAt() != null && order.getDeliveryOtpExpiresAt().isBefore(LocalDateTime.now())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Delivery OTP has expired. Move order to Out For Delivery again to generate a fresh OTP."
                );
            }
            if (!PasswordUtil.matches(deliveryOtp.trim(), order.getDeliveryOtpHash())) {
                throw new ApiException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid Delivery OTP. Please verify the 6-digit OTP with the customer."
                );
            }
            order.setDeliveryOtpVerified(true);
            order.setDeliveryOtpCode(null);
            order.setStatus(OrderTransactionStatus.SUCCESS);
            if (order.getCoinsEarned() == 0 && order.getUser() != null) {
                int earnedCoins = couponAndWalletService.awardCoinsOnDelivery(
                        order.getUser(), order.getOrderId(), order.getTotalAmount());
                order.setCoinsEarned(earnedCoins);
            }
            if (order.getPaymentStatus() == PaymentStatus.PENDING_COD) {
                order.setPaymentStatus(PaymentStatus.PAID);
                paymentRepository.findByOrderOrderId(order.getOrderId()).ifPresent(p -> {
                    p.setStatus(PaymentStatus.PAID);
                    p.setUpdatedAt(LocalDateTime.now());
                    paymentRepository.save(p);
                });
            }
        } else if (resolvedStatus == OrderStatus.CANCELLED) {
            if (!isOrderCancelled(order)) {
                restoreOrderStock(order);
                if (order.getCoinsUsed() > 0 && order.getUser() != null) {
                    couponAndWalletService.refundRedeemedCoins(
                            order.getUser(), order.getOrderId(), order.getCoinsUsed(), "Order Cancelled");
                }
            }
            order.setStatus(OrderTransactionStatus.FAILED);
        }

        order.setOrderStatus(resolvedStatus);
        order.setUpdatedAt(LocalDateTime.now());

        String eventDescription = (note != null && !note.isBlank())
                ? note.trim()
                : (resolvedStatus == OrderStatus.OUT_FOR_DELIVERY
                        ? "Out for delivery. 6-digit Delivery OTP sent to customer."
                        : (resolvedStatus == OrderStatus.DELIVERED
                                ? "Delivered and verified via customer Delivery OTP."
                                : resolvedStatus.getDefaultDescription()));

        boolean alreadyRecorded = order.getTrackingEvents().stream()
                .anyMatch(e -> e.getStatus() == resolvedStatus);
        if (!alreadyRecorded) {
            OrderTrackingEvent event = new OrderTrackingEvent();
            event.setOrder(order);
            event.setStatus(resolvedStatus);
            event.setTitle(resolvedStatus.getLabel());
            event.setDescription(eventDescription);
            event.setEventTime(LocalDateTime.now());
            order.getTrackingEvents().add(event);
        }

        Order saved = orderRepository.save(order);
        User customer = saved.getUser();
        if (customer != null) {
            if (resolvedStatus == OrderStatus.OUT_FOR_DELIVERY && generatedDeliveryOtp != null) {
                notificationService.notifyUser(
                        customer,
                        "Out for Delivery — OTP for #" + saved.getOrderNumber(),
                        "Your Order #" + saved.getOrderNumber() + " is out for delivery! Share Delivery OTP "
                                + generatedDeliveryOtp + " with your delivery executive upon arrival.",
                        "DELIVERY_OTP",
                        saved.getOrderId(),
                        generatedDeliveryOtp
                );
                emailService.sendEmailIfConfigured(
                        customer.getEmail(),
                        customer.getFullName(),
                        "Out for Delivery — Delivery OTP for #" + saved.getOrderNumber(),
                        "Your Order is Out for Delivery!",
                        "Share this 6-digit Delivery OTP only with your delivery partner when receiving Order #" + saved.getOrderNumber() + ".",
                        generatedDeliveryOtp
                );
            } else if (resolvedStatus == OrderStatus.DELIVERED) {
                notificationService.notifyUser(
                        customer,
                        "Order Delivered — #" + saved.getOrderNumber(),
                        "Your Order #" + saved.getOrderNumber() + " has been delivered (OTP verified). Enjoy your purchase!",
                        "ORDER_DELIVERED",
                        saved.getOrderId(),
                        null
                );
                emailService.sendEmailIfConfigured(
                        customer.getEmail(),
                        customer.getFullName(),
                        "Order Delivered — #" + saved.getOrderNumber(),
                        "Order Delivered Successfully!",
                        "Your Order #" + saved.getOrderNumber() + " has been delivered and OTP-verified. Thank you for shopping with Kartify!",
                        null
                );
            } else {
                notificationService.notifyUser(
                        customer,
                        "Order Update: " + resolvedStatus.getLabel() + " — #" + saved.getOrderNumber(),
                        eventDescription,
                        "ORDER_STATUS",
                        saved.getOrderId(),
                        null
                );
            }
        }

        return toOrderResponses(List.of(saved), false).get(0);
    }

    private void sendOrderPlacedNotifications(User user, Order order, String paymentLabel) {
        String amountText = "₹" + order.getTotalAmount().toPlainString();
        notificationService.notifyUser(
                user,
                "Order Confirmed — #" + order.getOrderNumber(),
                "Your order #" + order.getOrderNumber() + " (" + amountText + " via " + paymentLabel + ") is confirmed!",
                "ORDER_CONFIRMED",
                order.getOrderId(),
                null
        );
        emailService.sendEmailIfConfigured(
                user.getEmail(),
                user.getFullName(),
                "Order Confirmed — #" + order.getOrderNumber(),
                "Order Confirmed!",
                "Thank you for shopping with Kartify! Order #" + order.getOrderNumber() + " totaling " + amountText + " (" + paymentLabel + ") is confirmed.",
                null
        );
        notificationService.notifyAdmins(
                "New Order Placed — #" + order.getOrderNumber(),
                user.getFullName() + " placed Order #" + order.getOrderNumber() + " worth " + amountText + " (" + paymentLabel + ").",
                "ADMIN_ALERT",
                order.getOrderId()
        );
    }

    private String generateSixDigitOtp() {
        return String.valueOf(100000 + OTP_RANDOM.nextInt(900000));
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "registered account";
        String[] parts = email.split("@", 2);
        String name = parts[0];
        String visible = name.length() <= 2 ? name.substring(0, 1) : name.substring(0, 2);
        return visible + "***@" + parts[1];
    }

    private void restoreOrderStock(Order order) {
        for (OrderItem item : order.getItems()) {
            productRepository.findById(item.getProductId()).ifPresent(p -> {
                p.setStock(p.getStock() + item.getQuantity());
                productRepository.save(p);
            });
        }
    }

    private boolean isOrderCancelled(Order o) {
        return o.getOrderStatus() == OrderStatus.CANCELLED || o.getStatus() == OrderTransactionStatus.FAILED;
    }

    private boolean matchesStatus(Order o, OrderStatus targetStatus) {
        if (targetStatus == null) {
            return true;
        }
        if (targetStatus == OrderStatus.CANCELLED) {
            return isOrderCancelled(o);
        }
        return o.getOrderStatus() == targetStatus && o.getStatus() != OrderTransactionStatus.FAILED;
    }

    private boolean matchesQuery(Order o, String q) {
        if (q == null || q.isBlank()) {
            return true;
        }
        if (o.getOrderId() != null && o.getOrderId().toLowerCase().contains(q)) {
            return true;
        }
        return o.getItems().stream()
                .anyMatch(i -> i.getProductName() != null && i.getProductName().toLowerCase().contains(q));
    }

    private record OrderLineInput(Product product, int quantity) {}
    private record OrderCreationResult(Order order, boolean clearCart) {}
}
