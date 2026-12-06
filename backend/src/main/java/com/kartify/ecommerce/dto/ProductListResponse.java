package com.kartify.ecommerce.dto;

import com.kartify.ecommerce.model.UserRole;
import java.util.List;

public record ProductListResponse(
        String username,
        UserRole role,
        List<ProductResponse> products
) {}
