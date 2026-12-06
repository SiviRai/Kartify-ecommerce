package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.CouponAndWalletService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/wallet")
public class WalletController {

    private final CouponAndWalletService service;

    public WalletController(CouponAndWalletService service) {
        this.service = service;
    }

    @GetMapping
    public Map<String, Object> getWallet(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return service.getWalletSummary(user);
    }
}
