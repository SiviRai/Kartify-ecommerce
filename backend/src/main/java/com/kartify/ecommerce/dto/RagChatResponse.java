package com.kartify.ecommerce.dto;

import java.util.List;

public record RagChatResponse(
        String reply,
        String mode,
        String model,
        List<RagSourceItem> sources
) {}
