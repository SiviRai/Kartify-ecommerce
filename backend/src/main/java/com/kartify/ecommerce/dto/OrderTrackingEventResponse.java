package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.OrderTrackingEvent;
import java.time.LocalDateTime;

public record OrderTrackingEventResponse(
        Integer id,
        String status,
        String title,
        String description,
        LocalDateTime eventTime
) {
    public static OrderTrackingEventResponse from(OrderTrackingEvent e) {
        return new OrderTrackingEventResponse(
                e.getId(),
                e.getStatus() != null ? e.getStatus().name() : "",
                e.getTitle(),
                e.getDescription(),
                e.getEventTime()
        );
    }
}
