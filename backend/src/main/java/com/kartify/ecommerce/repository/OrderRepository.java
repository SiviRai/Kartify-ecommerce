package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.Order;
import com.kartify.ecommerce.model.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, String> {
    List<Order> findByUserUserIdOrderByCreatedAtDesc(Integer userId);
    List<Order> findByUserUserIdAndOrderStatusOrderByCreatedAtDesc(Integer userId, OrderStatus orderStatus);
    List<Order> findAllByOrderByCreatedAtDesc();
    Optional<Order> findByOrderIdAndUserUserId(String orderId, Integer userId);

    @Query("""
        SELECT COUNT(o) > 0
        FROM Order o
        JOIN o.items oi
        WHERE o.user.userId = :userId
          AND o.orderStatus = com.kartify.ecommerce.model.OrderStatus.DELIVERED
          AND oi.productId = :productId
        """)
    boolean hasUserPurchasedDeliveredProduct(@Param("userId") Integer userId, @Param("productId") Integer productId);

    @Query("""
        SELECT COALESCE(SUM(o.totalAmount), 0), COUNT(o)
        FROM Order o
        WHERE o.status = com.kartify.ecommerce.model.OrderTransactionStatus.SUCCESS
          AND o.orderStatus <> com.kartify.ecommerce.model.OrderStatus.CANCELLED
        """)
    List<Object[]> aggregateSuccessOrdersOverall();

    @Query("""
        SELECT COALESCE(SUM(o.totalAmount), 0), COUNT(o)
        FROM Order o
        WHERE o.status = com.kartify.ecommerce.model.OrderTransactionStatus.SUCCESS
          AND o.orderStatus <> com.kartify.ecommerce.model.OrderStatus.CANCELLED
          AND o.createdAt >= :start
          AND o.createdAt < :end
        """)
    List<Object[]> aggregateSuccessOrdersBetween(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end);

    @Query("""
        SELECT COALESCE(c.categoryName, 'Uncategorized'),
               COALESCE(SUM(oi.quantity), 0),
               COALESCE(SUM(oi.totalPrice), 0)
        FROM OrderItem oi
        JOIN oi.order o
        LEFT JOIN Product p ON p.productId = oi.productId
        LEFT JOIN p.categoryEntity c
        WHERE o.status = com.kartify.ecommerce.model.OrderTransactionStatus.SUCCESS
          AND o.orderStatus <> com.kartify.ecommerce.model.OrderStatus.CANCELLED
        GROUP BY c.categoryName
        ORDER BY SUM(oi.quantity) DESC
        """)
    List<Object[]> aggregateCategorySalesOverall();

    @Query("""
        SELECT COALESCE(c.categoryName, 'Uncategorized'),
               COALESCE(SUM(oi.quantity), 0),
               COALESCE(SUM(oi.totalPrice), 0)
        FROM OrderItem oi
        JOIN oi.order o
        LEFT JOIN Product p ON p.productId = oi.productId
        LEFT JOIN p.categoryEntity c
        WHERE o.status = com.kartify.ecommerce.model.OrderTransactionStatus.SUCCESS
          AND o.orderStatus <> com.kartify.ecommerce.model.OrderStatus.CANCELLED
          AND o.createdAt >= :start
          AND o.createdAt < :end
        GROUP BY c.categoryName
        ORDER BY SUM(oi.quantity) DESC
        """)
    List<Object[]> aggregateCategorySalesBetween(
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end);
}
