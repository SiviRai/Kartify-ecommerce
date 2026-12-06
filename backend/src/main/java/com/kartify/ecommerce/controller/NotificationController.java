package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.NotificationResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/notifications", "/api/admin/notifications"})
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public Map<String, Object> list(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        List<NotificationResponse> items = notificationService.getUserNotifications(user);
        long unread = notificationService.getUnreadCount(user);
        return Map.of(
                "unreadCount", unread,
                "notifications", items
        );
    }

    @PatchMapping("/{id}/read")
    public Map<String, Object> markRead(HttpServletRequest request, @PathVariable Long id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        long unread = notificationService.markRead(user, id);
        return Map.of("unreadCount", unread);
    }

    @PatchMapping("/read-all")
    public Map<String, Object> markAllRead(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        notificationService.markAllRead(user);
        return Map.of("unreadCount", 0L);
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return notificationService.subscribe(user);
    }
}
