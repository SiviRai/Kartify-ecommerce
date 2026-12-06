package com.kartify.ecommerce.adminservices;

import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.Category;
import com.kartify.ecommerce.model.Product;
import com.kartify.ecommerce.model.ProductImage;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.WishlistItem;
import com.kartify.ecommerce.repository.CartItemRepository;
import com.kartify.ecommerce.repository.CategoryRepository;
import com.kartify.ecommerce.repository.ProductRepository;
import com.kartify.ecommerce.repository.WishlistRepository;
import com.kartify.ecommerce.service.EmailService;
import com.kartify.ecommerce.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AdminProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;
    private final WishlistRepository wishlistRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public AdminProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            CartItemRepository cartItemRepository,
            WishlistRepository wishlistRepository,
            NotificationService notificationService,
            EmailService emailService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.cartItemRepository = cartItemRepository;
        this.wishlistRepository = wishlistRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    public List<ProductResponse> listActiveProducts() {
        return productRepository.findByActiveTrueOrderByProductIdDesc().stream()
                .map(ProductResponse::from)
                .toList();
    }

    @Transactional
    public ProductResponse addProduct(User admin, Map<String, Object> body) {
        if (body == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product details are required.");
        }

        String name = str(body.get("name"));
        String description = str(body.get("description"));
        String categoryInput = !str(body.get("category")).isBlank()
                ? str(body.get("category"))
                : str(body.get("categoryName"));
        String imageLink = firstNonBlank(
                str(body.get("imageUrl")),
                str(body.get("imageLink")),
                str(body.get("image"))
        );
        String brand = str(body.get("brand"));
        if (brand.isBlank()) {
            brand = "Kartify";
        }

        if (name.isBlank() || description.isBlank() || categoryInput.isBlank() || imageLink.isBlank()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Product name, description, category, and image link are required."
            );
        }

        BigDecimal price = parseDecimal(body.get("price"), "Price");
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Price must be greater than zero.");
        }

        Integer stock = parseInteger(body.get("stock"), "Stock");
        if (stock == null || stock < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Stock cannot be negative.");
        }

        Category category = resolveCategory(categoryInput, body.get("categoryId"));

        BigDecimal mrp = parseDecimal(body.get("mrp"), "MRP");
        if (mrp == null || mrp.compareTo(price) < 0) {
            mrp = price.multiply(BigDecimal.valueOf(1.2));
        }

        Product product = new Product();
        product.setName(name);
        product.setBrand(brand);
        product.setCategoryEntity(category);
        product.setDescription(description);
        product.setPrice(price);
        product.setMrp(mrp);
        product.setStock(stock);
        product.setRating(4.3);
        product.setReviewCount(0);
        product.setSellerName(admin != null ? admin.getFullName() : "Kartify Retail");
        product.setActive(true);

        ProductImage img = new ProductImage();
        img.setProduct(product);
        img.setImageUrl(imageLink);
        product.getImages().add(img);

        return ProductResponse.from(productRepository.save(product));
    }

    @Transactional
    public ProductResponse updateProduct(Integer productId, Map<String, Object> body) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        if (body.containsKey("name")) {
            String name = str(body.get("name"));
            if (name.isBlank()) throw new ApiException(HttpStatus.BAD_REQUEST, "Product name cannot be empty.");
            product.setName(name);
        }
        if (body.containsKey("brand")) {
            String brand = str(body.get("brand"));
            if (!brand.isBlank()) product.setBrand(brand);
        }
        if (body.containsKey("description")) {
            String desc = str(body.get("description"));
            if (desc.isBlank()) throw new ApiException(HttpStatus.BAD_REQUEST, "Description cannot be empty.");
            product.setDescription(desc);
        }
        BigDecimal previousPrice = product.getPrice();
        if (body.containsKey("price")) {
            BigDecimal price = parseDecimal(body.get("price"), "Price");
            if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Price must be greater than zero.");
            }
            product.setPrice(price);
        }
        if (body.containsKey("stock")) {
            Integer stock = parseInteger(body.get("stock"), "Stock");
            if (stock == null || stock < 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Stock cannot be negative.");
            }
            product.setStock(stock);
        }
        if (body.containsKey("category") || body.containsKey("categoryId")) {
            String catName = str(body.get("category"));
            product.setCategoryEntity(resolveCategory(catName, body.get("categoryId")));
        }
        String imageLink = firstNonBlank(str(body.get("imageUrl")), str(body.get("imageLink")), str(body.get("image")));
        if (!imageLink.isBlank()) {
            product.getImages().clear();
            ProductImage img = new ProductImage();
            img.setProduct(product);
            img.setImageUrl(imageLink);
            product.getImages().add(img);
        }
        if (body.containsKey("active")) {
            product.setActive(Boolean.parseBoolean(body.get("active").toString()));
        }

        product.setUpdatedAt(LocalDateTime.now());
        Product saved = productRepository.save(product);

        if (previousPrice != null && saved.getPrice() != null && saved.getPrice().compareTo(previousPrice) < 0) {
            notifyWishlistPriceDrop(saved, previousPrice, saved.getPrice());
        }

        return ProductResponse.from(saved);
    }

    private void notifyWishlistPriceDrop(Product product, BigDecimal oldPrice, BigDecimal newPrice) {
        BigDecimal savings = oldPrice.subtract(newPrice);
        List<WishlistItem> watchers = wishlistRepository.findByProductProductId(product.getProductId());
        for (WishlistItem item : watchers) {
            User watcher = item.getUser();
            if (watcher == null) continue;
            String title = "Price Dropped on Wishlist Item!";
            String msg = product.getName() + " dropped from ₹" + oldPrice.intValue()
                    + " to ₹" + newPrice.intValue() + " (Save ₹" + savings.intValue() + ")!";
            notificationService.notifyUser(
                    watcher,
                    title,
                    msg,
                    "PRICE_DROP",
                    String.valueOf(product.getProductId()),
                    null
            );
            emailService.sendEmailIfConfigured(
                    watcher.getEmail(),
                    watcher.getFullName(),
                    "Price Drop Alert: " + product.getName() + " is now ₹" + newPrice.intValue() + "!",
                    "Good News! Your Wishlist Item Dropped in Price",
                    msg + " Grab it before stock runs out!",
                    null
            );
        }
    }

    @Transactional
    public Map<String, Object> deleteProduct(Integer productId) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        // Remove deleted product from all customer carts while preserving historical order_items
        cartItemRepository.deleteByProductProductId(productId);
        product.setActive(false);
        product.setUpdatedAt(LocalDateTime.now());
        productRepository.save(product);

        return Map.of(
                "message", "Product deleted from storefront and removed from customer carts.",
                "productId", product.getProductId(),
                "name", product.getName()
        );
    }

    private Category resolveCategory(String categoryName, Object categoryIdObj) {
        if (categoryIdObj != null && !categoryIdObj.toString().isBlank()) {
            int cid = Integer.parseInt(categoryIdObj.toString().trim());
            return categoryRepository.findById(cid)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown category ID: " + cid));
        }
        return categoryRepository.findByCategoryNameIgnoreCase(categoryName)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown category: " + categoryName));
    }

    private String str(Object v) {
        return v != null ? v.toString().trim() : "";
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v;
        }
        return "";
    }

    private BigDecimal parseDecimal(Object v, String field) {
        if (v == null || v.toString().isBlank()) return null;
        try {
            return new BigDecimal(v.toString().trim());
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field + " must be a valid number.");
        }
    }

    private Integer parseInteger(Object v, String field) {
        if (v == null || v.toString().isBlank()) return null;
        try {
            return Integer.parseInt(v.toString().trim());
        } catch (NumberFormatException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, field + " must be a valid whole number.");
        }
    }
}
