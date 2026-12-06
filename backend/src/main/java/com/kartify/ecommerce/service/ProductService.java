package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.ProductListResponse;
import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.*;
import com.kartify.ecommerce.repository.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductReviewRepository reviewRepository;
    private final OrderRepository orderRepository;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            ProductReviewRepository reviewRepository,
            OrderRepository orderRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
    }

    public ProductListResponse search(
            User currentUser,
            String query,
            String category,
            String sortParam,
            BigDecimal minPrice,
            BigDecimal maxPrice) {

        Sort sort = switch (sortParam != null ? sortParam : "featured") {
            case "price_asc" -> Sort.by(Sort.Direction.ASC, "price");
            case "price_desc" -> Sort.by(Sort.Direction.DESC, "price");
            case "rating" -> Sort.by(Sort.Direction.DESC, "rating");
            default -> Sort.by(Sort.Direction.DESC, "productId");
        };

        List<ProductResponse> products = productRepository.searchProducts(
                        query != null ? query.trim() : null,
                        category != null ? category.trim() : null,
                        minPrice,
                        maxPrice,
                        sort
                ).stream()
                .map(ProductResponse::from)
                .toList();

        return new ProductListResponse(
                currentUser != null ? currentUser.getUsername() : null,
                currentUser != null ? currentUser.getRole() : null,
                products
        );
    }

    public List<String> getCategories() {
        return categoryRepository.findAllByOrderByCategoryNameAsc().stream()
                .map(Category::getCategoryName)
                .toList();
    }

    public Map<String, Object> getProductDetails(Integer id) {
        return getProductDetails(id, null);
    }

    public Map<String, Object> getProductDetails(Integer id, User currentUser) {
        Product product = productRepository.findById(id)
                .filter(Product::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
        List<ProductReview> reviews = reviewRepository.findByProductProductIdOrderByCreatedAtDesc(id);
        boolean canReview = currentUser != null
                && orderRepository.hasUserPurchasedDeliveredProduct(currentUser.getUserId(), id);

        String catName = product.getCategory();
        List<ProductResponse> allActive = productRepository.findByActiveTrueOrderByProductIdDesc().stream()
                .filter(p -> !p.getProductId().equals(id) && p.getStock() > 0)
                .map(ProductResponse::from)
                .toList();

        List<ProductResponse> sameCat = allActive.stream()
                .filter(p -> catName.equalsIgnoreCase(p.category()))
                .limit(2)
                .toList();
        List<ProductResponse> bundleProducts = new ArrayList<>(sameCat);
        if (bundleProducts.size() < 2) {
            allActive.stream()
                    .filter(p -> bundleProducts.stream().noneMatch(b -> b.id().equals(p.id())))
                    .limit(2 - bundleProducts.size())
                    .forEach(bundleProducts::add);
        }

        return Map.of(
                "product", ProductResponse.from(product),
                "reviews", reviews,
                "bundleProducts", bundleProducts,
                "canReview", canReview
        );
    }

    @Transactional
    public ProductReview addReview(Integer productId, User user, int rating, String comment) {
        if (rating < 1 || rating > 5 || comment == null || comment.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Rating (1-5) and review comment are required.");
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));

        boolean hasDelivered = orderRepository.hasUserPurchasedDeliveredProduct(user.getUserId(), productId);
        if (!hasDelivered) {
            throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "Only Verified Buyers who have received this delivered product can submit a review."
            );
        }

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setUserId(user.getUserId());
        review.setReviewerName(user.getFullName());
        review.setRating(rating);
        review.setComment(comment.trim());
        review.setVerifiedPurchase(true);
        ProductReview saved = reviewRepository.save(review);

        List<ProductReview> allReviews = reviewRepository.findByProductProductIdOrderByCreatedAtDesc(productId);
        double avg = allReviews.stream().mapToInt(ProductReview::getRating).average().orElse(product.getRating());
        product.setRating(Math.round(avg * 10.0) / 10.0);
        product.setReviewCount(allReviews.size());
        productRepository.save(product);

        return saved;
    }

    @Transactional
    public ProductResponse createProduct(User admin, Map<String, Object> body) {
        String name = asString(body.get("name"));
        String brand = asString(body.get("brand"));
        String categoryName = asString(body.get("category"));
        String description = asString(body.get("description"));
        String highlights = asString(body.get("highlights"));
        BigDecimal price = asDecimal(body.get("price"));
        BigDecimal mrp = asDecimal(body.get("mrp"));
        int stock = body.get("stock") != null ? Integer.parseInt(body.get("stock").toString()) : 20;

        if (name.isBlank() || brand.isBlank() || categoryName.isBlank() || price == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Name, brand, category, and price are required.");
        }

        Category category = categoryRepository.findByCategoryNameIgnoreCase(categoryName)
                .orElseGet(() -> {
                    Category c = new Category();
                    c.setCategoryName(categoryName);
                    return categoryRepository.save(c);
                });

        Product p = new Product();
        p.setName(name);
        p.setBrand(brand);
        p.setCategoryEntity(category);
        p.setDescription(description.isBlank() ? name + " by " + brand : description);
        p.setPrice(price);
        p.setMrp(mrp != null && mrp.compareTo(price) >= 0 ? mrp : price.multiply(BigDecimal.valueOf(1.25)));
        p.setStock(Math.max(0, stock));
        p.setHighlights(highlights);
        p.setRating(4.3);
        p.setReviewCount(0);
        p.setSellerName(admin.getFullName());

        List<String> urls = extractImageUrls(body);
        for (String url : urls) {
            ProductImage pi = new ProductImage();
            pi.setProduct(p);
            pi.setImageUrl(url);
            p.getImages().add(pi);
        }

        return ProductResponse.from(productRepository.save(p));
    }

    public ProductResponse updateProductStockOrPrice(Integer productId, BigDecimal price, Integer stock) {
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found."));
        if (price != null && price.compareTo(BigDecimal.ZERO) > 0) {
            p.setPrice(price);
        }
        if (stock != null && stock >= 0) {
            p.setStock(stock);
        }
        p.setUpdatedAt(LocalDateTime.now());
        return ProductResponse.from(productRepository.save(p));
    }

    private List<String> extractImageUrls(Map<String, Object> body) {
        List<String> urls = new ArrayList<>();
        Object multi = body.get("imageUrls");
        if (multi instanceof List<?> list) {
            for (Object item : list) {
                if (item != null && !item.toString().isBlank()) {
                    urls.add(item.toString().trim());
                }
            }
        }
        String single = asString(body.get("imageUrl"));
        if (!single.isBlank()) {
            for (String part : single.split(",")) {
                if (!part.isBlank() && !urls.contains(part.trim())) {
                    urls.add(part.trim());
                }
            }
        }
        if (urls.isEmpty()) {
            urls.add("https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80");
        }
        return urls;
    }

    private String asString(Object val) {
        return val != null ? val.toString().trim() : "";
    }

    private BigDecimal asDecimal(Object val) {
        if (val == null || val.toString().isBlank()) return null;
        return new BigDecimal(val.toString().trim());
    }
}
