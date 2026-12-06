package com.kartify.ecommerce.dto;

import java.util.List;

public record RagChatRequest(
        String message,
        List<ChatTurn> history,
        String language,
        String attachmentName,
        String attachmentType,
        String attachmentBase64
) {
    public record ChatTurn(String role, String content) {}
}
