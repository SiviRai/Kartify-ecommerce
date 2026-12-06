package com.kartify.ecommerce.service;

import com.kartify.ecommerce.dto.NotificationResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.AppNotification;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.model.UserRole;
import com.kartify.ecommerce.repository.NotificationRepository;
import com.kartify.ecommerce.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class NotificationService {

    private static final long SSE_TIMEOUT_MS = 30L * 60L * 1000L;

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final Map<Integer, CopyOnWriteArrayList<SseEmitter>> emittersByUser = new ConcurrentHashMap<>();

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    public SseEmitter subscribe(User user) {
        SseEmitter emitter = new SseEmitter(SSE_TIMEOUT_MS);
        Integer userId = user.getUserId();
        emittersByUser.computeIfAbsent(userId, ignored -> new CopyOnWriteArrayList<>()).add(emitter);

        Runnable cleanup = () -> removeEmitter(userId, emitter);
        emitter.onCompletion(cleanup);
        emitter.onTimeout(cleanup);
        emitter.onError(e -> cleanup.run());

        try {
            emitter.send(SseEmitter.event()
                    .name("connected")
                    .data(Map.of(
                            "userId", userId,
                            "role", user.getRole().name(),
                            "unreadCount", notificationRepository.countByRecipientUserIdAndIsReadFalse(userId)
                    )));
        } catch (IOException e) {
            removeEmitter(userId, emitter);
        }

        return emitter;
    }

    @Transactional
    public NotificationResponse notifyUser(
            User user,
            String title,
            String message,
            String type,
            String referenceId,
            String otpCode) {
        if (user == null || user.getUserId() == null) {
            return null;
        }
        AppNotification n = new AppNotification();
        n.setRecipientUserId(user.getUserId());
        n.setRecipientRole(user.getRole() != null ? user.getRole().name() : "CUSTOMER");
        n.setTitle(truncate(title, 155));
        n.setMessage(truncate(message, 595));
        n.setType(type != null ? type : "SYSTEM");
        n.setReferenceId(referenceId);
        n.setOtpCode(otpCode);
        n.setRead(false);

        AppNotification saved = notificationRepository.save(n);
        NotificationResponse dto = NotificationResponse.from(saved);
        pushEvent(user.getUserId(), "notification", dto);
        return dto;
    }

    @Transactional
    public void notifyAdmins(String title, String message, String type, String referenceId) {
        List<User> admins = userRepository.findAll().stream()
                .filter(u -> u.getRole() == UserRole.ADMIN)
                .toList();

        for (User admin : admins) {
            notifyUser(admin, title, message, type != null ? type : "ADMIN_ALERT", referenceId, null);
            pushEvent(admin.getUserId(), "admin-refresh", Map.of(
                    "type", type != null ? type : "ADMIN_ALERT",
                    "referenceId", referenceId != null ? referenceId : ""
            ));
        }
    }

    public List<NotificationResponse> getUserNotifications(User user) {
        return notificationRepository.findTop50ByRecipientUserIdOrderByCreatedAtDescIdDesc(user.getUserId())
                .stream()
                .map(NotificationResponse::from)
                .toList();
    }

    public long getUnreadCount(User user) {
        return notificationRepository.countByRecipientUserIdAndIsReadFalse(user.getUserId());
    }

    @Transactional
    public long markRead(User user, Long id) {
        AppNotification n = notificationRepository.findByIdAndRecipientUserId(id, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found."));
        if (!n.isRead()) {
            n.setRead(true);
            notificationRepository.save(n);
        }
        return getUnreadCount(user);
    }

    @Transactional
    public void markAllRead(User user) {
        List<AppNotification> unread = notificationRepository.findByRecipientUserIdAndIsReadFalse(user.getUserId());
        if (!unread.isEmpty()) {
            unread.forEach(n -> n.setRead(true));
            notificationRepository.saveAll(unread);
        }
    }

    private void pushEvent(Integer userId, String eventName, Object payload) {
        List<SseEmitter> userEmitters = emittersByUser.get(userId);
        if (userEmitters == null || userEmitters.isEmpty()) {
            return;
        }
        for (SseEmitter emitter : userEmitters) {
            try {
                emitter.send(SseEmitter.event().name(eventName).data(payload));
            } catch (Exception ex) {
                removeEmitter(userId, emitter);
            }
        }
    }

    private void removeEmitter(Integer userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = emittersByUser.get(userId);
        if (list != null) {
            list.remove(emitter);
        }
    }

    private String truncate(String val, int maxLen) {
        if (val == null) return "";
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
    }
}
