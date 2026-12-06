package com.kartify.ecommerce.dto;

public record RagSourceItem(
        String type,
        String id,
        String title,
        String subtitle,
        String link,
        String imageUrl
) {}
