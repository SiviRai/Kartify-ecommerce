package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.ProductListResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.ProductReview;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.ProductService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public ProductListResponse listProducts(
            HttpServletRequest request,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice) {
        User currentUser = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return productService.search(currentUser, q, category, sort, minPrice, maxPrice);
    }

    @GetMapping("/categories")
    public List<String> getCategories() {
        return productService.getCategories();
    }

    @GetMapping("/{id}")
    public Map<String, Object> getProductDetails(HttpServletRequest request, @PathVariable Integer id) {
        User currentUser = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return productService.getProductDetails(id, currentUser);
    }

    @PostMapping("/{id}/reviews")
    public ProductReview addReview(
            HttpServletRequest request,
            @PathVariable Integer id,
            @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        int rating = body.get("rating") != null ? Integer.parseInt(body.get("rating").toString()) : 5;
        String comment = body.get("comment") != null ? body.get("comment").toString() : "";
        return productService.addReview(id, user, rating, comment);
    }
}
