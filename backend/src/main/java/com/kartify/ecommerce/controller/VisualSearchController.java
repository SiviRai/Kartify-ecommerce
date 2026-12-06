package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.service.VisualSearchService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class VisualSearchController {

    private final VisualSearchService visualSearchService;

    public VisualSearchController(VisualSearchService visualSearchService) {
        this.visualSearchService = visualSearchService;
    }

    @PostMapping("/visual-search")
    public Map<String, Object> visualSearch(@RequestBody Map<String, String> body) {
        String imageBase64 = body != null ? body.get("imageBase64") : null;
        String imageUrl = body != null ? body.get("imageUrl") : null;
        String fileName = body != null ? body.get("fileName") : null;
        String hint = body != null ? body.get("hint") : null;
        return visualSearchService.searchByImage(imageBase64, imageUrl, fileName, hint);
    }
}
