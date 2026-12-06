package com.kartify.ecommerce.service;

import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.CoinTransaction;
import com.kartify.ecommerce.model.Coupon;
import com.kartify.ecommerce.model.CouponDiscountType;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.repository.CoinTransactionRepository;
import com.kartify.ecommerce.repository.CouponRepository;
import com.kartify.ecommerce.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CouponAndWalletService {

    private static final BigDecimal MAX_COIN_REDEEM_PERCENT = new BigDecimal("0.20");
    private static final int MAX_COINS_PER_ORDER = 500;

    private final CouponRepository couponRepository;
    private final CoinTransactionRepository coinTxRepository;
    private final UserRepository userRepository;

    public CouponAndWalletService(
            CouponRepository couponRepository,
            CoinTransactionRepository coinTxRepository,
            UserRepository userRepository) {
        this.couponRepository = couponRepository;
        this.coinTxRepository = coinTxRepository;
        this.userRepository = userRepository;
    }

    public record CouponQuote(Coupon coupon, String code, BigDecimal discountAmount, String message) {}

    public List<Coupon> listActiveCoupons() {
        LocalDateTime now = LocalDateTime.now();
        return couponRepository.findByActiveTrueOrderByIdDesc().stream()
                .filter(c -> c.getExpiresAt() == null || c.getExpiresAt().isAfter(now))
                .filter(c -> c.getUsedCount() < c.getUsageLimit())
                .toList();
    }

    public List<Coupon> listAllCoupons() {
        return couponRepository.findAllByOrderByIdDesc();
    }

    public CouponQuote validateCoupon(String rawCode, BigDecimal subtotal) {
        if (rawCode == null || rawCode.isBlank()) {
            return new CouponQuote(null, null, BigDecimal.ZERO, "No coupon applied");
        }
        String cleanCode = rawCode.trim().toUpperCase();
        Coupon coupon = couponRepository.findByCodeIgnoreCase(cleanCode)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid promo code: " + cleanCode));

        if (!coupon.isActive()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Promo code " + cleanCode + " is currently paused.");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Promo code " + cleanCode + " has expired.");
        }
        if (coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Promo code " + cleanCode + " usage limit has been reached.");
        }
        BigDecimal safeSubtotal = subtotal != null ? subtotal : BigDecimal.ZERO;
        if (safeSubtotal.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Minimum order value ₹" + coupon.getMinOrderAmount().intValue() + " required for " + cleanCode
            );
        }

        BigDecimal rawDiscount;
        if (coupon.getDiscountType() == CouponDiscountType.PERCENT) {
            rawDiscount = safeSubtotal
                    .multiply(coupon.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.DOWN);
        } else {
            rawDiscount = coupon.getDiscountValue();
        }

        BigDecimal maxCap = coupon.getMaxDiscountAmount() != null && coupon.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0
                ? coupon.getMaxDiscountAmount()
                : safeSubtotal;

        BigDecimal finalDiscount = rawDiscount.min(maxCap).min(safeSubtotal).max(BigDecimal.ZERO);

        return new CouponQuote(
                coupon,
                coupon.getCode(),
                finalDiscount,
                "Saved ₹" + finalDiscount.stripTrailingZeros().toPlainString() + " with " + coupon.getCode() + "!"
        );
    }

    public int calculateMaxRedeemableCoins(User user, BigDecimal subtotal, BigDecimal afterCouponTotal) {
        if (user == null || user.getSuperCoins() <= 0 || subtotal == null || subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        int twentyPercentCap = subtotal.multiply(MAX_COIN_REDEEM_PERCENT).intValue();
        int maxPayableReduction = Math.max(0, afterCouponTotal.subtract(BigDecimal.ONE).intValue());
        int cap = Math.min(MAX_COINS_PER_ORDER, Math.min(twentyPercentCap, maxPayableReduction));
        return Math.max(0, Math.min(user.getSuperCoins(), cap));
    }

    @Transactional
    public void recordCouponUsage(Coupon coupon) {
        if (coupon == null) return;
        coupon.setUsedCount(coupon.getUsedCount() + 1);
        couponRepository.save(coupon);
    }

    @Transactional
    public void deductCoinsForOrder(User user, String orderId, int coinsToUse) {
        if (user == null || coinsToUse <= 0) return;
        int current = user.getSuperCoins();
        if (current < coinsToUse) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Insufficient SuperCoins balance.");
        }
        user.setSuperCoins(current - coinsToUse);
        userRepository.save(user);

        CoinTransaction tx = new CoinTransaction();
        tx.setUser(user);
        tx.setOrderId(orderId);
        tx.setType("REDEEM");
        tx.setCoins(-coinsToUse);
        tx.setDescription("Redeemed " + coinsToUse + " SuperCoins on Order #" + orderId);
        coinTxRepository.save(tx);
    }

    @Transactional
    public void refundRedeemedCoins(User user, String orderId, int coinsUsed, String reasonLabel) {
        if (user == null || coinsUsed <= 0) return;
        user.setSuperCoins(user.getSuperCoins() + coinsUsed);
        userRepository.save(user);

        CoinTransaction tx = new CoinTransaction();
        tx.setUser(user);
        tx.setOrderId(orderId);
        tx.setType("REFUND");
        tx.setCoins(coinsUsed);
        tx.setDescription("Refunded " + coinsUsed + " SuperCoins (" + reasonLabel + " #" + orderId + ")");
        coinTxRepository.save(tx);
    }

    @Transactional
    public int awardCoinsOnDelivery(User user, String orderId, BigDecimal orderTotal) {
        if (user == null || orderTotal == null || orderTotal.compareTo(BigDecimal.ZERO) <= 0) {
            return 0;
        }
        int earned = Math.max(5, Math.min(MAX_COINS_PER_ORDER, orderTotal.multiply(BigDecimal.valueOf(4)).divide(BigDecimal.valueOf(100), 0, RoundingMode.FLOOR).intValue()));
        user.setSuperCoins(user.getSuperCoins() + earned);
        userRepository.save(user);

        CoinTransaction tx = new CoinTransaction();
        tx.setUser(user);
        tx.setOrderId(orderId);
        tx.setType("EARN");
        tx.setCoins(earned);
        tx.setDescription("Earned " + earned + " SuperCoins (4% cashback) on delivered Order #" + orderId);
        coinTxRepository.save(tx);
        return earned;
    }

    public Map<String, Object> getWalletSummary(User user) {
        User freshUser = userRepository.findById(user.getUserId()).orElse(user);
        List<CoinTransaction> history = coinTxRepository.findByUserUserIdOrderByCreatedAtDesc(freshUser.getUserId());
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("balance", freshUser.getSuperCoins());
        out.put("coinValueInr", 1);
        out.put("earnRatePercent", 4);
        out.put("maxRedeemPercent", 20);
        out.put("maxRedeemPerOrder", MAX_COINS_PER_ORDER);
        out.put("transactions", history.stream().map(tx -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", tx.getId());
            row.put("orderId", tx.getOrderId());
            row.put("type", tx.getType());
            row.put("coins", tx.getCoins());
            row.put("description", tx.getDescription());
            row.put("createdAt", tx.getCreatedAt());
            return row;
        }).toList());
        return out;
    }

    @Transactional
    public Coupon createCoupon(Map<String, Object> body) {
        String code = body.get("code") != null ? body.get("code").toString().trim().toUpperCase() : "";
        String title = body.get("title") != null ? body.get("title").toString().trim() : "";
        if (code.length() < 3 || title.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Coupon code and title are required.");
        }
        if (couponRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Coupon code " + code + " already exists.");
        }

        Coupon coupon = new Coupon();
        coupon.setCode(code);
        coupon.setTitle(title);
        coupon.setDescription(body.get("description") != null ? body.get("description").toString().trim() : title);
        String typeStr = body.get("discountType") != null ? body.get("discountType").toString().trim().toUpperCase() : "PERCENT";
        coupon.setDiscountType("FLAT".equals(typeStr) ? CouponDiscountType.FLAT : CouponDiscountType.PERCENT);
        coupon.setDiscountValue(new BigDecimal(body.getOrDefault("discountValue", "10").toString()));
        coupon.setMinOrderAmount(new BigDecimal(body.getOrDefault("minOrderAmount", "499").toString()));
        coupon.setMaxDiscountAmount(new BigDecimal(body.getOrDefault("maxDiscountAmount", "500").toString()));
        coupon.setUsageLimit(Integer.parseInt(body.getOrDefault("usageLimit", "500").toString()));
        int days = Integer.parseInt(body.getOrDefault("validDays", "90").toString());
        coupon.setExpiresAt(LocalDateTime.now().plusDays(Math.max(1, days)));
        coupon.setActive(true);
        return couponRepository.save(coupon);
    }

    @Transactional
    public Coupon toggleCoupon(Integer id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Coupon not found."));
        coupon.setActive(!coupon.isActive());
        return couponRepository.save(coupon);
    }

    @Transactional
    public void deleteCoupon(Integer id) {
        if (!couponRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Coupon not found.");
        }
        couponRepository.deleteById(id);
    }
}
