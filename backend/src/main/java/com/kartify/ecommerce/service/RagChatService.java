package com.kartify.ecommerce.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.dto.RagChatRequest;
import com.kartify.ecommerce.dto.RagChatResponse;
import com.kartify.ecommerce.dto.RagSourceItem;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.Order;
import com.kartify.ecommerce.model.OrderStatus;
import com.kartify.ecommerce.model.Product;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.repository.OrderRepository;
import com.kartify.ecommerce.repository.ProductRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class RagChatService {

    private static final Logger log = LoggerFactory.getLogger(RagChatService.class);

    private static final Pattern BUDGET_MAX_PATTERN = Pattern.compile(
            "(?:under|below|less\\s+than|within|max|upto|up\\s+to|ke\\s+andar|tak|se\\s+kam)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d{2,6})|(?:₹|rs\\.?|inr)?\\s*(\\d{2,6})\\s*(?:ke\\s+andar|ke\\s+neeche|tak|or\\s+less)",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern BUDGET_MIN_PATTERN = Pattern.compile(
            "(?:above|over|more\\s+than|min|at\\s+least|se\\s+upar|se\\s+zyada)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d{2,6})",
            Pattern.CASE_INSENSITIVE
    );

    private static final List<PolicyDoc> STORE_POLICIES = List.of(
            new PolicyDoc(
                    "SHIPPING",
                    "Shipping & Delivery Charges",
                    "Free shipping is available on all orders above ₹999. Orders under ₹999 have a flat ₹49 delivery fee. Standard delivery takes 2–4 business days via Express Kart Logistics.",
                    "/orders",
                    List.of("shipping", "delivery", "charge", "fee", "free", "pincode", "fast", "kab", "kitne", "din")
            ),
            new PolicyDoc(
                    "DELIVERY_OTP",
                    "6-Digit Delivery OTP Security",
                    "When an order becomes Out for Delivery, Kartify generates a unique 6-digit Delivery OTP visible ONLY to the customer on My Orders & Tracking and sent to their registered email/Notification Bell. Share it with the delivery agent at handover so the order can be marked Delivered.",
                    "/orders",
                    List.of("delivery", "otp", "handover", "delivered", "code", "out", "verify", "agent", "boy")
            ),
            new PolicyDoc(
                    "CANCEL_OTP",
                    "Order Cancellation & Cancel OTP",
                    "Orders in Order Confirmed or Product Packed stage can be cancelled from My Orders & Tracking. Click Cancel Order -> Send Cancel OTP -> enter the 6-digit OTP from your Notification Bell or Email. Stock is restored immediately and prepaid refunds initiate automatically.",
                    "/orders",
                    List.of("cancel", "cancellation", "otp", "stop", "mistake", "stock")
            ),
            new PolicyDoc(
                    "RETURNS_REFUNDS",
                    "7-Day Returns & Razorpay Refunds",
                    "Delivered orders can be returned within 7 days from My Orders & Tracking using the Return Order button. Prepaid Razorpay (UPI, Card, Netbanking, Wallet) refunds reflect in 3–5 business days. Failed Razorpay payments never clear your cart.",
                    "/help",
                    List.of("return", "refund", "razorpay", "payment", "failed", "upi", "card", "cod", "cash", "paisa", "wapas")
            ),
            new PolicyDoc(
                    "EMAIL_AUTH",
                    "Sign Up Email OTP & Forgot Password",
                    "Both Customer Sign Up (/register) and Admin Registration (/admin/login) verify your real email with a 6-digit Email OTP. Forgot Password on both login pages also sends a real 6-digit Reset OTP to your registered email.",
                    "/help",
                    List.of("signup", "sign", "register", "forgot", "password", "reset", "email", "mail", "account", "login")
            )
    );

    private static final Map<String, List<String>> HINGLISH_SYNONYMS = Map.ofEntries(
            Map.entry("joota", List.of("shoe", "shoes", "sneaker", "sneakers", "footwear")),
            Map.entry("joote", List.of("shoe", "shoes", "sneaker", "sneakers", "footwear")),
            Map.entry("shoe", List.of("shoes", "sneaker", "sneakers", "footwear")),
            Map.entry("shoes", List.of("shoe", "sneaker", "sneakers", "footwear")),
            Map.entry("sneakers", List.of("shoe", "shoes", "footwear")),
            Map.entry("kapde", List.of("fashion", "shirt", "jacket", "denim", "tee")),
            Map.entry("jacket", List.of("fashion", "denim")),
            Map.entry("shirt", List.of("fashion", "cotton", "tee")),
            Map.entry("ghadi", List.of("watch", "smartwatch")),
            Map.entry("watch", List.of("smartwatch", "electronics")),
            Map.entry("chashma", List.of("fashion", "accessory")),
            Map.entry("phone", List.of("mobile", "smartphone", "mobiles")),
            Map.entry("mobile", List.of("smartphone", "mobiles", "phone")),
            Map.entry("laptop", List.of("mobiles", "notebook", "ssd")),
            Map.entry("headphones", List.of("earbuds", "audio", "electronics", "anc")),
            Map.entry("earphone", List.of("earbuds", "audio", "electronics")),
            Map.entry("earbuds", List.of("audio", "electronics", "anc")),
            Map.entry("khana", List.of("kitchen", "cookware", "kettle", "bottle")),
            Map.entry("tohfa", List.of("gift", "gifts", "hamper", "perfume"))
    );

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final VisualSearchService visualSearchService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String hfToken;
    private final String hfModel;
    private final String hfUrl;

    public RagChatService(
            ProductRepository productRepository,
            OrderRepository orderRepository,
            VisualSearchService visualSearchService,
            ObjectMapper objectMapper,
            @Value("${huggingface.api.token:}") String hfToken,
            @Value("${huggingface.api.model:Qwen/Qwen2.5-7B-Instruct}") String hfModel,
            @Value("${huggingface.api.url:https://router.huggingface.co/v1/chat/completions}") String hfUrl) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.visualSearchService = visualSearchService;
        this.objectMapper = objectMapper;
        this.hfToken = hfToken != null ? hfToken.trim() : "";
        this.hfModel = (hfModel != null && !hfModel.isBlank()) ? hfModel.trim() : "Qwen/Qwen2.5-7B-Instruct";
        this.hfUrl = (hfUrl != null && !hfUrl.isBlank()) ? hfUrl.trim() : "https://router.huggingface.co/v1/chat/completions";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public boolean isHuggingFaceConfigured() {
        return !hfToken.isBlank() && !hfToken.startsWith("hf_your_");
    }

    public Map<String, Object> getStatus() {
        boolean ready = isHuggingFaceConfigured();
        return Map.of(
                "huggingFaceConfigured", ready,
                "model", hfModel,
                "mode", ready ? "HUGGINGFACE_RAG" : "MYSQL_RETRIEVAL_READY",
                "retrievalSource", "Live MySQL Catalog + Orders + Store Policies"
        );
    }

    public RagChatResponse chat(User user, RagChatRequest req) {
        boolean hasAttachment = req != null && req.attachmentBase64() != null && !req.attachmentBase64().isBlank();
        if (req == null || ((req.message() == null || req.message().isBlank()) && !hasAttachment)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please type a question or attach a photo / PDF for Kartify AI.");
        }
        String query = (req.message() != null && !req.message().isBlank())
                ? req.message().trim()
                : ("IMAGE".equalsIgnoreCase(req.attachmentType())
                        ? "Analyze this uploaded photo and find matching products on Kartify"
                        : "Summarize this document and match items on Kartify");

        if (hasAttachment && "IMAGE".equalsIgnoreCase(req.attachmentType())) {
            return handleImageAttachmentChat(user, req, query);
        }

        String pdfExtractedText = null;
        if (hasAttachment && ("PDF".equalsIgnoreCase(req.attachmentType()) || "TEXT".equalsIgnoreCase(req.attachmentType()))) {
            pdfExtractedText = extractDocumentText(req.attachmentBase64(), req.attachmentType());
        }

        String combinedQuery = (pdfExtractedText != null && !pdfExtractedText.isBlank())
                ? (query + " " + (pdfExtractedText.length() > 800 ? pdfExtractedText.substring(0, 800) : pdfExtractedText))
                : query;

        RetrievedBundle retrieved = retrieveFromDatabase(user, combinedQuery);
        String extraDocContext = (pdfExtractedText != null && !pdfExtractedText.isBlank())
                ? ("\n### ATTACHED DOCUMENT (" + (req.attachmentName() != null ? req.attachmentName() : "file.pdf") + ") CONTENT:\n"
                        + (pdfExtractedText.length() > 2500 ? pdfExtractedText.substring(0, 2500) + "..." : pdfExtractedText) + "\n")
                : "";

        if (isHuggingFaceConfigured()) {
            try {
                String generated = generateWithHuggingFace(
                        user, query, req.history(), retrieved.contextPrompt() + extraDocContext, req.language());
                if (generated != null && !generated.isBlank()) {
                    return new RagChatResponse(generated.trim(), "HUGGINGFACE_RAG", hfModel, retrieved.sources());
                }
            } catch (Exception ex) {
                log.warn("Hugging Face inference call fell back to MySQL RAG summary: {}", ex.getMessage());
            }
        }

        if (pdfExtractedText != null) {
            String docSummaryReply = buildDocumentFallbackReply(req.attachmentName(), pdfExtractedText, retrieved);
            return new RagChatResponse(
                    docSummaryReply,
                    "MULTIMODAL_PDF_RAG",
                    isHuggingFaceConfigured() ? hfModel + " (PDF Reader)" : "Apache PDFBox + MySQL RAG",
                    retrieved.sources()
            );
        }

        String fallbackReply = buildRetrievedFallbackReply(user, query, retrieved);
        return new RagChatResponse(
                fallbackReply,
                "MYSQL_RETRIEVAL_READY",
                isHuggingFaceConfigured() ? hfModel + " (Fallback)" : "MySQL RAG Retriever",
                retrieved.sources()
        );
    }

    @SuppressWarnings("unchecked")
    private RagChatResponse handleImageAttachmentChat(User user, RagChatRequest req, String query) {
        Map<String, Object> vis = visualSearchService.searchByImage(
                req.attachmentBase64(), null, req.attachmentName(), query);
        String detectedLabel = String.valueOf(vis.getOrDefault("detectedLabel", "Product Photo"));
        String dominantColor = String.valueOf(vis.getOrDefault("dominantColor", "Neutral"));
        List<Map<String, Object>> rawMatches = (List<Map<String, Object>>) vis.getOrDefault("matches", List.of());

        List<RagSourceItem> sources = new ArrayList<>();
        StringBuilder sb = new StringBuilder();
        sb.append("I analyzed your photo");
        if (req.attachmentName() != null && !req.attachmentName().isBlank()) {
            sb.append(" (").append(req.attachmentName()).append(")");
        }
        sb.append(" — detected: ").append(detectedLabel)
                .append(" [Color: ").append(dominantColor).append("].\n\n");

        if (rawMatches.isEmpty()) {
            sb.append("No close matches found in the live catalog.");
        } else {
            sb.append("Top visually matching Kartify products:\n");
            for (Map<String, Object> row : rawMatches.stream().limit(4).toList()) {
                ProductResponse p = (ProductResponse) row.get("product");
                int pct = Integer.parseInt(String.valueOf(row.getOrDefault("matchPercent", 80)));
                sb.append("• ").append(p.name()).append(" — ₹").append(p.price().toPlainString())
                        .append(" (").append(pct).append("% Visual Match)\n");
                sources.add(new RagSourceItem(
                        "PRODUCT",
                        String.valueOf(p.id()),
                        p.name(),
                        pct + "% Match • ₹" + p.price().toPlainString() + " • " + p.category(),
                        "/product/" + p.id(),
                        p.imageUrl()
                ));
            }
        }
        return new RagChatResponse(sb.toString().trim(), "MULTIMODAL_VISION", "Kartify Visual Lens + RAG", sources);
    }

    private String extractDocumentText(String base64Payload, String attachmentType) {
        try {
            String clean = base64Payload.trim();
            int commaIdx = clean.indexOf(',');
            if (clean.startsWith("data:") && commaIdx > 0) {
                clean = clean.substring(commaIdx + 1);
            }
            byte[] bytes = Base64.getDecoder().decode(clean);
            if ("TEXT".equalsIgnoreCase(attachmentType)) {
                return new String(bytes, StandardCharsets.UTF_8).trim();
            }
            try (PDDocument doc = Loader.loadPDF(bytes)) {
                PDFTextStripper stripper = new PDFTextStripper();
                return stripper.getText(doc).trim();
            }
        } catch (Exception ex) {
            log.warn("Document extraction failed: {}", ex.getMessage());
            return "";
        }
    }

    private String buildDocumentFallbackReply(String fileName, String pdfText, RetrievedBundle retrieved) {
        String nameLabel = (fileName != null && !fileName.isBlank()) ? fileName : "Uploaded Document";
        StringBuilder sb = new StringBuilder();
        sb.append("Read document: ").append(nameLabel).append("\n\n");
        if (pdfText == null || pdfText.isBlank()) {
            sb.append("This PDF appears to be scanned/image-only with no selectable text. Try attaching a screenshot image of it instead so Kartify Lens can scan it visually!");
        } else {
            String[] lines = Arrays.stream(pdfText.split("\\r?\\n"))
                    .map(String::trim)
                    .filter(l -> !l.isBlank())
                    .limit(6)
                    .toArray(String[]::new);
            sb.append("Key details extracted:\n");
            for (String line : lines) {
                sb.append("• ").append(line.length() > 140 ? line.substring(0, 140) + "..." : line).append("\n");
            }
            if (!retrieved.sources().isEmpty()) {
                sb.append("\nRelated items found in Kartify MySQL:\n");
                for (RagSourceItem s : retrieved.sources().stream().limit(4).toList()) {
                    sb.append("• ").append(s.title()).append(" — ").append(s.subtitle()).append("\n");
                }
            }
        }
        return sb.toString().trim();
    }

    private RetrievedBundle retrieveFromDatabase(User user, String query) {
        String lower = query.toLowerCase(Locale.ROOT);
        Set<String> tokens = extractSearchTokens(lower);

        BigDecimal maxBudget = extractBudget(BUDGET_MAX_PATTERN, lower);
        BigDecimal minBudget = extractBudget(BUDGET_MIN_PATTERN, lower);

        boolean asksOrder = containsAny(lower, List.of("order", "track", "status", "ship", "deliver", "ord", "mera", "cancel", "return", "last", "recent"));
        boolean asksPolicy = containsAny(lower, List.of("otp", "policy", "refund", "cancel", "return", "shipping", "delivery", "charge", "razorpay", "cod", "password", "forgot", "email", "signup", "help"));

        // 1. Retrieve relevant live MySQL products
        List<Product> activeProducts = productRepository.findByActiveTrueOrderByProductIdDesc();
        List<ScoredProduct> scoredProducts = new ArrayList<>();
        for (Product p : activeProducts) {
            if (maxBudget != null && p.getPrice().compareTo(maxBudget) > 0) continue;
            if (minBudget != null && p.getPrice().compareTo(minBudget) < 0) continue;

            int score = scoreProduct(p, tokens, maxBudget, minBudget);
            if (score > 0 || maxBudget != null || minBudget != null) {
                scoredProducts.add(new ScoredProduct(p, score));
            }
        }
        scoredProducts.sort((a, b) -> {
            int cmp = Integer.compare(b.score(), a.score());
            if (cmp != 0) return cmp;
            return b.product().getPrice().compareTo(a.product().getPrice());
        });

        boolean hasStrongMatch = scoredProducts.stream().anyMatch(sp -> sp.score() > 1);
        List<Product> topProducts = scoredProducts.stream()
                .filter(sp -> !hasStrongMatch || sp.score() > 1)
                .limit(4)
                .map(ScoredProduct::product)
                .toList();

        // If user asked a general catalog question like "best deals" or "kya milta hai", include top catalog items
        if (topProducts.isEmpty() && !asksOrder && !asksPolicy && !activeProducts.isEmpty()) {
            topProducts = activeProducts.stream().limit(4).toList();
        }

        // 2. Retrieve live customer orders (strictly scoped to logged-in user)
        List<Order> matchedOrders = List.of();
        if (user != null && (asksOrder || lower.contains("ord"))) {
            List<Order> myOrders = orderRepository.findByUserUserIdOrderByCreatedAtDesc(user.getUserId());
            List<Order> idMatches = myOrders.stream()
                    .filter(o -> o.getOrderId() != null && lower.contains(o.getOrderId().toLowerCase(Locale.ROOT)))
                    .toList();
            matchedOrders = !idMatches.isEmpty() ? idMatches : myOrders.stream().limit(3).toList();
        }

        // 3. Retrieve relevant Store Policy chunks
        List<PolicyDoc> matchedPolicies = STORE_POLICIES.stream()
                .map(doc -> new AbstractMap.SimpleEntry<>(doc, scorePolicy(doc, tokens)))
                .filter(e -> e.getValue() > 0 || (asksPolicy && e.getKey().id().contains("OTP")))
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .limit(3)
                .map(Map.Entry::getKey)
                .toList();

        // Build Sources list (for UI clickable cards) + Augmented Context prompt for Hugging Face LLM
        List<RagSourceItem> sources = new ArrayList<>();
        StringBuilder ctx = new StringBuilder();

        if (!topProducts.isEmpty()) {
            ctx.append("### RETRIEVED LIVE PRODUCTS FROM KARTIFY MYSQL CATALOG:\n");
            for (Product p : topProducts) {
                String stockNote = p.getStock() > 0 ? ("In Stock: " + p.getStock()) : "Out of Stock";
                ctx.append(String.format(
                        "- [Product #%d] %s | Brand: %s | Category: %s | Price: ₹%s (MRP: ₹%s) | Rating: %.1f | %s | Description: %s\n",
                        p.getProductId(), p.getName(), p.getBrand(), p.getCategory(),
                        p.getPrice().toPlainString(), p.getMrp().toPlainString(),
                        p.getRating(), stockNote, p.getDescription()
                ));
                sources.add(new RagSourceItem(
                        "PRODUCT",
                        String.valueOf(p.getProductId()),
                        p.getName(),
                        "₹" + p.getPrice().toPlainString() + " • " + p.getCategory() + " • " + stockNote,
                        "/product/" + p.getProductId(),
                        p.getImageUrl()
                ));
            }
            ctx.append("\n");
        }

        if (user != null && !matchedOrders.isEmpty()) {
            ctx.append("### RETRIEVED LIVE ORDERS FOR LOGGED-IN USER (@").append(user.getUsername()).append("):\n");
            for (Order o : matchedOrders) {
                String otpNote = (o.getOrderStatus() == OrderStatus.OUT_FOR_DELIVERY
                        && !o.isDeliveryOtpVerified()
                        && o.getDeliveryOtpCode() != null)
                        ? (" | Delivery OTP: " + o.getDeliveryOtpCode())
                        : "";
                ctx.append(String.format(
                        "- Order #%s | Status: %s | Total: ₹%s | Payment: %s (%s)%s\n",
                        o.getOrderNumber(),
                        o.getOrderStatus().getLabel(),
                        o.getTotalAmount().toPlainString(),
                        o.getPaymentMethod(),
                        o.getPaymentStatus(),
                        otpNote
                ));
                sources.add(new RagSourceItem(
                        "ORDER",
                        o.getOrderId(),
                        "Order #" + o.getOrderNumber(),
                        o.getOrderStatus().getLabel() + " • ₹" + o.getTotalAmount().toPlainString(),
                        "/orders/" + o.getOrderId(),
                        null
                ));
            }
            ctx.append("\n");
        } else if (user == null && asksOrder) {
            ctx.append("### ORDER TRACKING NOTE:\n- Visitor is NOT logged in. Politely ask them to sign in at /login to track their personal orders.\n\n");
        }

        if (!matchedPolicies.isEmpty()) {
            ctx.append("### RETRIEVED KARTIFY STORE POLICIES & FAQS:\n");
            for (PolicyDoc doc : matchedPolicies) {
                ctx.append("- ").append(doc.title()).append(": ").append(doc.content()).append("\n");
                sources.add(new RagSourceItem(
                        "POLICY",
                        doc.id(),
                        doc.title(),
                        doc.content().length() > 90 ? doc.content().substring(0, 90) + "..." : doc.content(),
                        doc.link(),
                        null
                ));
            }
        }

        return new RetrievedBundle(ctx.toString(), sources);
    }

    private String generateWithHuggingFace(
            User user,
            String query,
            List<RagChatRequest.ChatTurn> history,
            String retrievedContext,
            String languageCode) throws Exception {
        String langLabel = resolveLanguageLabel(languageCode);
        String systemPrompt = """
                You are Kartify AI, a helpful, honest e-commerce shopping and support assistant.
                Answer ONLY using the RETRIEVED CONTEXT provided below (real products from MySQL, the logged-in user's real orders, and Kartify store policies).
                Rules:
                - Preferred response language: %s. Respond naturally in %s.
                - Output clean plain text (do NOT include raw markdown **asterisks**).
                - NEVER invent products, prices, or order IDs that are not in the RETRIEVED CONTEXT.
                - Keep answers concise (3–5 short lines or bullet points) with exact ₹ prices.
                - If no matching product exists in the context, clearly say so and suggest checking categories on Kartify.
                """.formatted(langLabel, langLabel);

        String userIdentity = user != null
                ? ("Logged-in Customer: " + user.getFullName() + " (@" + user.getUsername() + ")\n")
                : "Visitor: Guest (not signed in)\n";

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of(
                "role", "system",
                "content", systemPrompt + "\n" + userIdentity + "\n" + retrievedContext
        ));

        if (history != null && !history.isEmpty()) {
            int start = Math.max(0, history.size() - 4);
            for (int i = start; i < history.size(); i++) {
                RagChatRequest.ChatTurn turn = history.get(i);
                if (turn != null && turn.content() != null && !turn.content().isBlank()) {
                    String role = "assistant".equalsIgnoreCase(turn.role()) ? "assistant" : "user";
                    messages.add(Map.of("role", role, "content", turn.content().trim()));
                }
            }
        }
        messages.add(Map.of("role", "user", "content", query));

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", hfModel);
        payload.put("messages", messages);
        payload.put("temperature", 0.3);
        payload.put("max_tokens", 380);

        String body = objectMapper.writeValueAsString(payload);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(hfUrl))
                .timeout(Duration.ofSeconds(30))
                .header("Authorization", "Bearer " + hfToken)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("HF API HTTP " + response.statusCode() + ": " + response.body());
        }

        JsonNode root = objectMapper.readTree(response.body());
        return root.path("choices").path(0).path("message").path("content").asText("");
    }

    private String buildRetrievedFallbackReply(User user, String query, RetrievedBundle retrieved) {
        if (retrieved.sources().isEmpty()) {
            return "I could not find a direct match for \"" + query + "\". You can browse Electronics, Fashion, Footwear, Mobiles & Laptops, Home & Kitchen, or Gifts & Beauty — or ask: \"Products under ₹1500\" or \"How does Delivery OTP work?\".";
        }
        StringBuilder sb = new StringBuilder("Here is what I found from Kartify's live database:\n\n");
        for (RagSourceItem s : retrieved.sources()) {
            sb.append("• ").append(s.title()).append(" — ").append(s.subtitle()).append("\n");
        }
        if (user == null && query.toLowerCase(Locale.ROOT).contains("order")) {
            sb.append("\nPlease sign in at Sign In (/login) to view or track your personal orders.");
        }
        if (!isHuggingFaceConfigured()) {
            sb.append("\n(Live MySQL RAG Retrieval active — add your HF_API_TOKEN in .env anytime for conversational Hugging Face LLM replies.)");
        }
        return sb.toString().trim();
    }

    private String resolveLanguageLabel(String code) {
        if (code == null) return "English";
        return switch (code.trim().toLowerCase(Locale.ROOT)) {
            case "hi" -> "Hindi";
            case "te" -> "Telugu";
            case "ta" -> "Tamil";
            case "kn" -> "Kannada";
            case "pa" -> "Punjabi";
            default -> "English";
        };
    }

    private Set<String> extractSearchTokens(String lower) {
        Set<String> tokens = new LinkedHashSet<>();
        for (String raw : lower.split("[^a-z0-9]+")) {
            if (raw.length() < 2) continue;
            tokens.add(raw);
            List<String> syns = HINGLISH_SYNONYMS.get(raw);
            if (syns != null) {
                tokens.addAll(syns);
            }
        }
        return tokens;
    }

    private BigDecimal extractBudget(Pattern pattern, String lower) {
        Matcher m = pattern.matcher(lower);
        if (m.find()) {
            String num = m.group(1) != null ? m.group(1) : m.group(2);
            if (num != null) {
                return new BigDecimal(num);
            }
        }
        return null;
    }

    private int scoreProduct(Product p, Set<String> tokens, BigDecimal maxBudget, BigDecimal minBudget) {
        String name = (p.getName() != null ? p.getName() : "").toLowerCase(Locale.ROOT);
        String cat = (p.getCategory() != null ? p.getCategory() : "").toLowerCase(Locale.ROOT);
        String brand = (p.getBrand() != null ? p.getBrand() : "").toLowerCase(Locale.ROOT);
        String desc = (p.getDescription() != null ? p.getDescription() : "").toLowerCase(Locale.ROOT);

        int score = 0;
        for (String t : tokens) {
            if (name.contains(t)) score += 5;
            if (cat.contains(t)) score += 4;
            if (brand.contains(t)) score += 3;
            if (desc.contains(t)) score += 2;
        }
        if (score == 0 && (maxBudget != null || minBudget != null)) {
            score = 1;
        }
        return score;
    }

    private int scorePolicy(PolicyDoc doc, Set<String> tokens) {
        int score = 0;
        for (String kw : doc.keywords()) {
            if (tokens.contains(kw)) score += 3;
        }
        return score;
    }

    private boolean containsAny(String text, List<String> words) {
        for (String w : words) {
            if (text.contains(w)) return true;
        }
        return false;
    }

    private record PolicyDoc(String id, String title, String content, String link, List<String> keywords) {}
    private record ScoredProduct(Product product, int score) {}
    private record RetrievedBundle(String contextPrompt, List<RagSourceItem> sources) {}
}
