package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.CartSummaryResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.CartService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartSummaryResponse getCart(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return cartService.getCartSummary(user);
    }

    @GetMapping("/count")
    public Map<String, Integer> getCartCount(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return Map.of("count", cartService.getCartCount(user));
    }

    @PostMapping({"/add", ""})
    public CartSummaryResponse addToCart(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        Integer productId = body.get("productId") != null ? Integer.parseInt(body.get("productId").toString()) : null;
        int quantity = body.get("quantity") != null ? Integer.parseInt(body.get("quantity").toString()) : 1;
        return cartService.addToCart(user, productId, quantity);
    }

    @PutMapping("/update")
    public CartSummaryResponse updateByProduct(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        Integer productId = body.get("productId") != null ? Integer.parseInt(body.get("productId").toString()) : null;
        int quantity = body.get("quantity") != null ? Integer.parseInt(body.get("quantity").toString()) : 0;
        return cartService.updateQuantityByProduct(user, productId, quantity);
    }

    @PutMapping("/{itemId}")
    public CartSummaryResponse updateQuantity(
            HttpServletRequest request,
            @PathVariable Integer itemId,
            @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        int quantity = Integer.parseInt(body.get("quantity").toString());
        return cartService.updateQuantity(user, itemId, quantity);
    }

    @DeleteMapping("/remove")
    public CartSummaryResponse removeByProduct(
            HttpServletRequest request,
            @RequestParam(required = false) Integer productId,
            @RequestBody(required = false) Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        Integer resolvedId = productId;
        if (resolvedId == null && body != null && body.get("productId") != null) {
            resolvedId = Integer.parseInt(body.get("productId").toString());
        }
        return cartService.removeByProduct(user, resolvedId);
    }

    @DeleteMapping("/{itemId}")
    public CartSummaryResponse removeItem(HttpServletRequest request, @PathVariable Integer itemId) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return cartService.removeItem(user, itemId);
    }
}
