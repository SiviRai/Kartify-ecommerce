package com.kartify.ecommerce.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class Order {
    @Id
    @Column(name = "order_id", nullable = false, length = 64)
    private String orderId;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal subtotal;

    @Column(name = "discount_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "delivery_fee", nullable = false, precision = 10, scale = 2)
    private BigDecimal deliveryFee = BigDecimal.ZERO;

    @Column(name = "coupon_code", length = 40)
    private String couponCode;

    @Column(name = "coupon_discount", nullable = false, precision = 10, scale = 2, columnDefinition = "DECIMAL(10,2) NOT NULL DEFAULT 0.00")
    private BigDecimal couponDiscount = BigDecimal.ZERO;

    @Column(name = "coins_used", nullable = false, columnDefinition = "INT NOT NULL DEFAULT 0")
    private int coinsUsed = 0;

    @Column(name = "coins_earned", nullable = false, columnDefinition = "INT NOT NULL DEFAULT 0")
    private int coinsEarned = 0;

    @Column(name = "total_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OrderTransactionStatus status = OrderTransactionStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_status", nullable = false, length = 30)
    private OrderStatus orderStatus = OrderStatus.ORDER_CONFIRMED;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false, length = 30)
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false, length = 30)
    private PaymentStatus paymentStatus;

    @Column(name = "payment_id", length = 64)
    private String paymentId;

    @Column(name = "transaction_id", length = 80)
    private String transactionId;

    @Column(name = "delivery_name", nullable = false, length = 120)
    private String deliveryName;

    @Column(name = "delivery_phone", nullable = false, length = 20)
    private String deliveryPhone;

    @Column(name = "delivery_address_text", nullable = false, length = 500)
    private String deliveryAddressText;

    @Column(name = "delivery_partner_name", length = 120)
    private String deliveryPartnerName = "Express Kart Logistics";

    @Column(name = "return_reason", length = 255)
    private String returnReason;

    @JsonIgnore
    @Column(name = "delivery_otp_hash", length = 120)
    private String deliveryOtpHash;

    @JsonIgnore
    @Column(name = "delivery_otp_code", length = 16)
    private String deliveryOtpCode;

    @Column(name = "delivery_otp_expires_at")
    private LocalDateTime deliveryOtpExpiresAt;

    @Column(name = "delivery_otp_verified", nullable = false)
    private boolean deliveryOtpVerified = false;

    @JsonIgnore
    @Column(name = "cancel_otp_hash", length = 120)
    private String cancelOtpHash;

    @Column(name = "cancel_otp_expires_at")
    private LocalDateTime cancelOtpExpiresAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("eventTime ASC")
    private List<OrderTrackingEvent> trackingEvents = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    public String getId() { return orderId; }
    public String getOrderId() { return orderId; }
    public String getOrderNumber() { return orderId; }
    public void setOrderId(String orderId) { this.orderId = orderId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public BigDecimal getSubtotal() { return subtotal; }
    public void setSubtotal(BigDecimal subtotal) { this.subtotal = subtotal; }

    public BigDecimal getDiscountAmount() { return discountAmount; }
    public void setDiscountAmount(BigDecimal discountAmount) { this.discountAmount = discountAmount; }

    public BigDecimal getDeliveryFee() { return deliveryFee; }
    public void setDeliveryFee(BigDecimal deliveryFee) { this.deliveryFee = deliveryFee; }

    public String getCouponCode() { return couponCode; }
    public void setCouponCode(String couponCode) { this.couponCode = couponCode; }

    public BigDecimal getCouponDiscount() { return couponDiscount; }
    public void setCouponDiscount(BigDecimal couponDiscount) { this.couponDiscount = couponDiscount != null ? couponDiscount : BigDecimal.ZERO; }

    public int getCoinsUsed() { return coinsUsed; }
    public void setCoinsUsed(int coinsUsed) { this.coinsUsed = Math.max(0, coinsUsed); }

    public int getCoinsEarned() { return coinsEarned; }
    public void setCoinsEarned(int coinsEarned) { this.coinsEarned = Math.max(0, coinsEarned); }

    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }

    public OrderTransactionStatus getStatus() { return status; }
    public void setStatus(OrderTransactionStatus status) { this.status = status; }

    public OrderStatus getOrderStatus() { return orderStatus; }
    public void setOrderStatus(OrderStatus orderStatus) { this.orderStatus = orderStatus; }

    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }

    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }

    public String getPaymentId() { return paymentId; }
    public void setPaymentId(String paymentId) { this.paymentId = paymentId; }

    public String getTransactionId() { return transactionId; }
    public void setTransactionId(String transactionId) { this.transactionId = transactionId; }

    public String getDeliveryName() { return deliveryName; }
    public void setDeliveryName(String deliveryName) { this.deliveryName = deliveryName; }

    public String getDeliveryPhone() { return deliveryPhone; }
    public void setDeliveryPhone(String deliveryPhone) { this.deliveryPhone = deliveryPhone; }

    public String getDeliveryAddressText() { return deliveryAddressText; }
    public void setDeliveryAddressText(String deliveryAddressText) { this.deliveryAddressText = deliveryAddressText; }

    public String getDeliveryPartnerName() { return deliveryPartnerName; }
    public void setDeliveryPartnerName(String deliveryPartnerName) { this.deliveryPartnerName = deliveryPartnerName; }

    public String getReturnReason() { return returnReason; }
    public void setReturnReason(String returnReason) { this.returnReason = returnReason; }

    public String getDeliveryOtpHash() { return deliveryOtpHash; }
    public void setDeliveryOtpHash(String deliveryOtpHash) { this.deliveryOtpHash = deliveryOtpHash; }

    public String getDeliveryOtpCode() { return deliveryOtpCode; }
    public void setDeliveryOtpCode(String deliveryOtpCode) { this.deliveryOtpCode = deliveryOtpCode; }

    public LocalDateTime getDeliveryOtpExpiresAt() { return deliveryOtpExpiresAt; }
    public void setDeliveryOtpExpiresAt(LocalDateTime deliveryOtpExpiresAt) { this.deliveryOtpExpiresAt = deliveryOtpExpiresAt; }

    public boolean isDeliveryOtpVerified() { return deliveryOtpVerified; }
    public void setDeliveryOtpVerified(boolean deliveryOtpVerified) { this.deliveryOtpVerified = deliveryOtpVerified; }

    public String getCancelOtpHash() { return cancelOtpHash; }
    public void setCancelOtpHash(String cancelOtpHash) { this.cancelOtpHash = cancelOtpHash; }

    public LocalDateTime getCancelOtpExpiresAt() { return cancelOtpExpiresAt; }
    public void setCancelOtpExpiresAt(LocalDateTime cancelOtpExpiresAt) { this.cancelOtpExpiresAt = cancelOtpExpiresAt; }

    public List<OrderItem> getItems() { return items; }
    public void setItems(List<OrderItem> items) { this.items = items; }

    public List<OrderTrackingEvent> getTrackingEvents() { return trackingEvents; }
    public void setTrackingEvents(List<OrderTrackingEvent> trackingEvents) { this.trackingEvents = trackingEvents; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public String getCustomerEmail() {
        return user != null ? user.getEmail() : "";
    }
}
