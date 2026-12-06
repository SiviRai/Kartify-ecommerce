package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.Product;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.WishlistItem;
import com.kartify.ecommerce.repository.ProductRepository;
import com.kartify.ecommerce.repository.WishlistRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final ProductRepository productRepository;

    public WishlistService(WishlistRepository wishlistRepository, ProductRepository productRepository) {
        this.wishlistRepository = wishlistRepository;
        this.productRepository = productRepository;
    }

    public List<Map<String, Object>> getWishlist(User user) {
        return wishlistRepository.findByUserUserIdOrderByCreatedAtDesc(user.getUserId()).stream()
                .filter(w -> w.getProduct() != null && w.getProduct().isActive())
                .map(w -> {
                    ProductResponse prod = ProductResponse.from(w.getProduct());
                    BigDecimal currentPrice = w.getProduct().getPrice();
                    BigDecimal savedPrice = w.getSavedPrice() != null ? w.getSavedPrice() : currentPrice;
                    BigDecimal priceDrop = savedPrice.subtract(currentPrice).max(BigDecimal.ZERO);

                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", w.getId());
                    row.put("product", prod);
                    row.put("savedPrice", savedPrice);
                    row.put("priceDrop", priceDrop);
                    row.put("createdAt", w.getCreatedAt());
                    return row;
                })
                .toList();
    }

    public List<Integer> getWishlistProductIds(User user) {
        return wishlistRepository.findByUserUserIdOrderByCreatedAtDesc(user.getUserId()).stream()
                .filter(w -> w.getProduct() != null && w.getProduct().isActive())
                .map(w -> w.getProduct().getProductId())
                .toList();
    }

    @Transactional
    public Map<String, Object> toggle(User user, Integer productId) {
        Product product = productRepository.findById(productId)
                .filter(Product::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        Optional<WishlistItem> existing = wishlistRepository.findByUserUserIdAndProductProductId(
                user.getUserId(), productId);
        boolean wishlisted;
        if (existing.isPresent()) {
            wishlistRepository.delete(existing.get());
            wishlisted = false;
        } else {
            WishlistItem item = new WishlistItem();
            item.setUser(user);
            item.setProduct(product);
            item.setSavedPrice(product.getPrice());
            wishlistRepository.save(item);
            wishlisted = true;
        }

        return Map.of(
                "wishlisted", wishlisted,
                "productId", productId,
                "productIds", getWishlistProductIds(user),
                "message", wishlisted ? "Saved to your wishlist" : "Removed from wishlist"
        );
    }

    @Transactional
    public Map<String, Object> remove(User user, Integer productId) {
        wishlistRepository.findByUserUserIdAndProductProductId(user.getUserId(), productId)
                .ifPresent(wishlistRepository::delete);
        return Map.of(
                "removed", true,
                "productId", productId,
                "productIds", getWishlistProductIds(user)
        );
    }
}
