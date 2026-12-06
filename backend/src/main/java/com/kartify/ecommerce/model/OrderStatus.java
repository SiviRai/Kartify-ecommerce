package com.kartify.ecommerce.model;

public enum OrderStatus {
    ORDER_CONFIRMED("Order Confirmed", "Your order has been received and confirmed."),
    PRODUCT_PACKED("Product Packed", "Seller has packed your item and handed it over for dispatch."),
    SHIPPED("Shipped", "Your package is in transit at the regional logistics hub."),
    OUT_FOR_DELIVERY("Out for Delivery", "Delivery partner is out for delivery to your address."),
    DELIVERED("Delivered", "Package delivered successfully."),
    CANCELLED("Cancelled", "Order has been cancelled and stock restored."),
    RETURNED("Returned", "Return completed and refund initiated if prepaid.");

    private final String label;
    private final String defaultDescription;

    OrderStatus(String label, String defaultDescription) {
        this.label = label;
        this.defaultDescription = defaultDescription;
    }

    public String getLabel() {
        return label;
    }

    public String getDefaultDescription() {
        return defaultDescription;
    }

    public boolean isTerminal() {
        return this == DELIVERED || this == CANCELLED || this == RETURNED;
    }

    public OrderStatus nextStatus() {
        return switch (this) {
            case ORDER_CONFIRMED -> PRODUCT_PACKED;
            case PRODUCT_PACKED -> SHIPPED;
            case SHIPPED -> OUT_FOR_DELIVERY;
            case OUT_FOR_DELIVERY, DELIVERED -> DELIVERED;
            case CANCELLED -> CANCELLED;
            case RETURNED -> RETURNED;
        };
    }
}
