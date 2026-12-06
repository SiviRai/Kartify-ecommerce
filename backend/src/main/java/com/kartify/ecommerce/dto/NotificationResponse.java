package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.AppNotification;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        String title,
        String message,
        String type,
        String referenceId,
        String otpCode,
        boolean read,
        LocalDateTime createdAt
) {
    public static NotificationResponse from(AppNotification n) {
        return new NotificationResponse(
                n.getId(),
                n.getTitle(),
                n.getMessage(),
                n.getType(),
                n.getReferenceId(),
                n.getOtpCode(),
                n.isRead(),
                n.getCreatedAt()
        );
    }
}
