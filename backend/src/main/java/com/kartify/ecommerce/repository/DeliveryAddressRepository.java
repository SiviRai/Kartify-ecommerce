package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.DeliveryAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface DeliveryAddressRepository extends JpaRepository<DeliveryAddress, Integer> {
    List<DeliveryAddress> findByUserUserIdOrderByIsDefaultDescIdDesc(Integer userId);
    Optional<DeliveryAddress> findByIdAndUserUserId(Integer id, Integer userId);
}
