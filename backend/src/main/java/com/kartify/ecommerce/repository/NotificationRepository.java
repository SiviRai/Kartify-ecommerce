package com.kartify.ecommerce.repository;

import com.kartify.ecommerce.model.AppNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<AppNotification, Long> {
    List<AppNotification> findTop50ByRecipientUserIdOrderByCreatedAtDescIdDesc(Integer recipientUserId);
    long countByRecipientUserIdAndIsReadFalse(Integer recipientUserId);
    List<AppNotification> findByRecipientUserIdAndIsReadFalse(Integer recipientUserId);
    Optional<AppNotification> findByIdAndRecipientUserId(Long id, Integer recipientUserId);
}
