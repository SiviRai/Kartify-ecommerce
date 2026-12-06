package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.CartItemResponse;
import com.kartify.ecommerce.dto.CartSummaryResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.CartItem;
import com.kartify.ecommerce.model.Product;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.repository.CartItemRepository;
import com.kartify.ecommerce.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    public static final BigDecimal FREE_SHIPPING_THRESHOLD = BigDecimal.valueOf(999);
    public static final BigDecimal STANDARD_SHIPPING_FEE = BigDecimal.valueOf(50);

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;

    public CartService(CartItemRepository cartItemRepository, ProductRepository productRepository) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
    }

    public CartSummaryResponse getCartSummary(User user) {
        List<CartItem> cartItems = cartItemRepository.findByUserUserIdOrderByIdDesc(user.getUserId());
        List<CartItemResponse> items = cartItems.stream().map(CartItemResponse::from).toList();

        BigDecimal mrpTotal = BigDecimal.ZERO;
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalQty = 0;

        for (CartItem item : cartItems) {
            BigDecimal qty = BigDecimal.valueOf(item.getQuantity());
            mrpTotal = mrpTotal.add(item.getProduct().getMrp().multiply(qty));
            subtotal = subtotal.add(item.getProduct().getPrice().multiply(qty));
            totalQty += item.getQuantity();
        }

        BigDecimal discount = mrpTotal.subtract(subtotal).max(BigDecimal.ZERO);
        BigDecimal shipping = calculateShipping(subtotal);
        BigDecimal total = subtotal.add(shipping);

        return new CartSummaryResponse(
                items,
                items.size(),
                totalQty,
                mrpTotal,
                subtotal,
                discount,
                shipping,
                shipping,
                total,
                total
        );
    }

    public int getCartCount(User user) {
        return cartItemRepository.findByUserUserIdOrderByIdDesc(user.getUserId()).stream()
                .mapToInt(CartItem::getQuantity)
                .sum();
    }

    @Transactional
    public CartSummaryResponse addToCart(User user, Integer productId, int quantity) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        if (quantity < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Quantity must be at least 1.");
        }

        Product product = productRepository.findById(productId)
                .filter(Product::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Product not found."));

        CartItem item = cartItemRepository.findByUserUserIdAndProductProductId(user.getUserId(), productId)
                .orElseGet(() -> {
                    CartItem ci = new CartItem();
                    ci.setUser(user);
                    ci.setProduct(product);
                    ci.setQuantity(0);
                    return ci;
                });

        int nextQty = item.getQuantity() + quantity;
        if (nextQty > product.getStock()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + product.getStock() + " units left in stock.");
        }
        item.setQuantity(nextQty);
        cartItemRepository.save(item);
        return getCartSummary(user);
    }

    @Transactional
    public CartSummaryResponse updateQuantityByProduct(User user, Integer productId, int quantity) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        CartItem item = cartItemRepository.findByUserUserIdAndProductProductId(user.getUserId(), productId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Item not found in your cart."));
        return applyQuantityUpdate(user, item, quantity);
    }

    @Transactional
    public CartSummaryResponse updateQuantity(User user, Integer itemId, int quantity) {
        CartItem item = cartItemRepository.findById(itemId)
                .filter(ci -> ci.getUser().getUserId().equals(user.getUserId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Cart item not found."));
        return applyQuantityUpdate(user, item, quantity);
    }

    @Transactional
    public CartSummaryResponse removeByProduct(User user, Integer productId) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        CartItem item = cartItemRepository.findByUserUserIdAndProductProductId(user.getUserId(), productId)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Item not found in your cart."));
        cartItemRepository.delete(item);
        return getCartSummary(user);
    }

    @Transactional
    public CartSummaryResponse removeItem(User user, Integer itemId) {
        CartItem item = cartItemRepository.findById(itemId)
                .filter(ci -> ci.getUser().getUserId().equals(user.getUserId()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Cart item not found."));
        cartItemRepository.delete(item);
        return getCartSummary(user);
    }

    private CartSummaryResponse applyQuantityUpdate(User user, CartItem item, int quantity) {
        if (quantity <= 0) {
            cartItemRepository.delete(item);
        } else {
            if (quantity > item.getProduct().getStock()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + item.getProduct().getStock() + " units available in stock.");
            }
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }
        return getCartSummary(user);
    }

    public static BigDecimal calculateShipping(BigDecimal subtotal) {
        if (subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        return subtotal.compareTo(FREE_SHIPPING_THRESHOLD) > 0 ? BigDecimal.ZERO : STANDARD_SHIPPING_FEE;
    }
}
