package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.dto.RagChatRequest;
import com.kartify.ecommerce.dto.RagChatResponse;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.service.RagChatService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/chat")
public class RagChatController {

    private final RagChatService ragChatService;

    public RagChatController(RagChatService ragChatService) {
        this.ragChatService = ragChatService;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return ragChatService.getStatus();
    }

    @PostMapping("/rag")
    public RagChatResponse chat(HttpServletRequest request, @RequestBody RagChatRequest body) {
        User currentUser = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return ragChatService.chat(currentUser, body);
    }
}
