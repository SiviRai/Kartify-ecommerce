package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.model.Coupon;
import com.kartify.ecommerce.service.CouponAndWalletService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/coupons")
public class CouponController {

    private final CouponAndWalletService service;

    public CouponController(CouponAndWalletService service) {
        this.service = service;
    }

    @GetMapping("/active")
    public List<Coupon> getActiveCoupons() {
        return service.listActiveCoupons();
    }

    @PostMapping("/validate")
    public Map<String, Object> validateCoupon(@RequestBody Map<String, Object> body) {
        String code = body != null && body.get("code") != null ? body.get("code").toString() : "";
        BigDecimal subtotal = body != null && body.get("subtotal") != null
                ? new BigDecimal(body.get("subtotal").toString())
                : BigDecimal.ZERO;

        CouponAndWalletService.CouponQuote quote = service.validateCoupon(code, subtotal);
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("valid", quote.coupon() != null);
        res.put("code", quote.code());
        res.put("discountAmount", quote.discountAmount());
        res.put("message", quote.message());
        return res;
    }
}
