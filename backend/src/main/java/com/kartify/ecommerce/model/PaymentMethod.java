package com.kartify.ecommerce.model;

public enum PaymentMethod {
    RAZORPAY("Razorpay Online"),
    UPI("UPI"),
    DEBIT_CARD("Debit Card"),
    CREDIT_CARD("Credit Card"),
    NET_BANKING("Net Banking"),
    CASH_ON_DELIVERY("Cash on Delivery");

    private final String label;

    PaymentMethod(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
