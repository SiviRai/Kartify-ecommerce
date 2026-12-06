package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.WishlistService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public List<Map<String, Object>> getMyWishlist(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return wishlistService.getWishlist(user);
    }

    @GetMapping("/ids")
    public List<Integer> getWishlistIds(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return wishlistService.getWishlistProductIds(user);
    }

    @PostMapping("/toggle/{productId}")
    public Map<String, Object> toggleWishlist(HttpServletRequest request, @PathVariable Integer productId) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return wishlistService.toggle(user, productId);
    }

    @DeleteMapping("/{productId}")
    public Map<String, Object> removeFromWishlist(HttpServletRequest request, @PathVariable Integer productId) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return wishlistService.remove(user, productId);
    }
}
