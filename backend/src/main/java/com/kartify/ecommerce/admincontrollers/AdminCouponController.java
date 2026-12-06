package com.kartify.ecommerce.admincontrollers;

import com.kartify.ecommerce.model.Coupon;
import com.kartify.ecommerce.service.CouponAndWalletService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/coupons")
public class AdminCouponController {

    private final CouponAndWalletService service;

    public AdminCouponController(CouponAndWalletService service) {
        this.service = service;
    }

    @GetMapping
    public List<Coupon> getAllCoupons() {
        return service.listAllCoupons();
    }

    @PostMapping
    public ResponseEntity<Coupon> createCoupon(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createCoupon(body));
    }

    @PatchMapping("/{id}/toggle")
    public Coupon toggleCoupon(@PathVariable Integer id) {
        return service.toggleCoupon(id);
    }

    @DeleteMapping("/{id}")
    public Map<String, Object> deleteCoupon(@PathVariable Integer id) {
        service.deleteCoupon(id);
        return Map.of("deleted", true, "id", id);
    }
}
