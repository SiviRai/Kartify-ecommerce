package com.kartify.ecommerce.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.Product;
import com.kartify.ecommerce.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class VisualSearchService {

    private static final int GRID_SIZE = 4; // 4x4 spatial RGB grid = 48 dims
    private static final int HUE_BINS = 12;
    private static final int SAT_BINS = 6;
    private static final int VAL_BINS = 6;
    private static final int FEATURE_LEN = GRID_SIZE * GRID_SIZE * 3 + HUE_BINS + SAT_BINS + VAL_BINS;

    private final ProductRepository productRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String hfToken;
    private final String hfUrl;
    private final ConcurrentHashMap<Integer, CachedSignature> catalogSignatureCache = new ConcurrentHashMap<>();

    public VisualSearchService(
            ProductRepository productRepository,
            ObjectMapper objectMapper,
            @Value("${huggingface.api.token:}") String hfToken,
            @Value("${huggingface.api.url:https://router.huggingface.co/v1/chat/completions}") String hfUrl) {
        this.productRepository = productRepository;
        this.objectMapper = objectMapper;
        this.hfToken = hfToken != null ? hfToken.trim() : "";
        this.hfUrl = (hfUrl != null && !hfUrl.isBlank()) ? hfUrl.trim() : "https://router.huggingface.co/v1/chat/completions";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public Map<String, Object> searchByImage(
            String imageBase64,
            String imageUrl,
            String fileName,
            String hint) {

        BufferedImage queryImg = loadQueryImage(imageBase64, imageUrl);
        if (queryImg == null && (hint == null || hint.isBlank()) && (fileName == null || fileName.isBlank())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Please upload a valid image file or paste an image URL.");
        }

        float[] queryVec = queryImg != null ? extractVisualFeatures(queryImg) : null;
        String dominantColor = queryImg != null ? detectDominantColorName(queryImg) : "Neutral";

        List<String> semanticTokens = new ArrayList<>();
        String visionSummary = null;

        // Optional Vision AI enhancement if HF token is configured
        if (!hfToken.isBlank() && !hfToken.startsWith("hf_your_") && (imageBase64 != null || imageUrl != null)) {
            visionSummary = tryVisionLabel(imageBase64 != null && !imageBase64.isBlank() ? imageBase64 : imageUrl);
            if (visionSummary != null && !visionSummary.isBlank()) {
                semanticTokens.addAll(tokenize(visionSummary));
            }
        }

        if (fileName != null && !fileName.isBlank()) {
            semanticTokens.addAll(tokenize(fileName));
        }
        if (hint != null && !hint.isBlank()) {
            semanticTokens.addAll(tokenize(hint));
        }

        List<Product> activeProducts = productRepository.findByActiveTrueOrderByProductIdDesc();
        List<ScoredMatch> scored = new ArrayList<>();

        for (Product product : activeProducts) {
            double visualSim = 0.0;
            if (queryVec != null && product.getImageUrl() != null && !product.getImageUrl().isBlank()) {
                float[] prodVec = getOrComputeProductFeatures(product);
                if (prodVec != null) {
                    visualSim = cosineSimilarity(queryVec, prodVec);
                }
            }

            double textSim = computeSemanticMatch(product, semanticTokens);

            // Combine pixel/color-grid similarity + semantic clues (if available)
            double combined;
            if (!semanticTokens.isEmpty() && queryVec != null) {
                combined = (visualSim * 0.52) + (textSim * 0.48);
            } else if (queryVec != null) {
                combined = visualSim;
            } else {
                combined = textSim;
            }

            int matchPercent = (int) Math.min(99, Math.max(45, Math.round(combined * 100.0)));
            scored.add(new ScoredMatch(product, combined, matchPercent));
        }

        scored.sort(Comparator.comparingDouble(ScoredMatch::score).reversed());

        List<Map<String, Object>> matches = scored.stream()
                .limit(8)
                .map(sm -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("product", ProductResponse.from(sm.product()));
                    item.put("matchPercent", sm.matchPercent());
                    return item;
                })
                .toList();

        String topCategory = matches.isEmpty()
                ? "All Products"
                : ((ProductResponse) matches.get(0).get("product")).category();

        String detectedLabel = visionSummary != null && !visionSummary.isBlank()
                ? visionSummary
                : (!semanticTokens.isEmpty()
                        ? topCategory + " • " + dominantColor
                        : dominantColor + " Palette • " + topCategory);

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("detectedLabel", detectedLabel);
        response.put("dominantColor", dominantColor);
        response.put("topCategory", topCategory);
        response.put("engine", (visionSummary != null)
                ? "Vision AI + Spatial Color Similarity"
                : "Kartify Lens (4x4 Spatial RGB + HSV Visual Matching)");
        response.put("matches", matches);
        return response;
    }

    private BufferedImage loadQueryImage(String imageBase64, String imageUrl) {
        if (imageBase64 != null && !imageBase64.isBlank()) {
            try {
                String clean = imageBase64.trim();
                int commaIdx = clean.indexOf(',');
                if (clean.startsWith("data:") && commaIdx > 0) {
                    clean = clean.substring(commaIdx + 1);
                }
                byte[] bytes = Base64.getDecoder().decode(clean);
                BufferedImage img = ImageIO.read(new ByteArrayInputStream(bytes));
                if (img != null) return img;
            } catch (Exception ignored) {
                // fallback to imageUrl if provided
            }
        }
        if (imageUrl != null && !imageUrl.isBlank()) {
            return fetchRemoteImage(imageUrl.trim());
        }
        return null;
    }

    private float[] getOrComputeProductFeatures(Product product) {
        String url = product.getImageUrl();
        CachedSignature cached = catalogSignatureCache.get(product.getProductId());
        if (cached != null && Objects.equals(cached.url(), url)) {
            return cached.vector();
        }
        String fastUrl = url.contains("unsplash.com") && url.contains("w=700")
                ? url.replace("w=700", "w=240")
                : url;
        BufferedImage img = fetchRemoteImage(fastUrl);
        if (img == null) {
            return null;
        }
        float[] vec = extractVisualFeatures(img);
        catalogSignatureCache.put(product.getProductId(), new CachedSignature(url, vec));
        return vec;
    }

    private BufferedImage fetchRemoteImage(String url) {
        try {
            if (!url.startsWith("http://") && !url.startsWith("https://")) {
                return null;
            }
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "Mozilla/5.0 KartifyVisualLens/1.0")
                    .GET()
                    .build();
            HttpResponse<byte[]> res = httpClient.send(req, HttpResponse.BodyHandlers.ofByteArray());
            if (res.statusCode() >= 200 && res.statusCode() < 300 && res.body() != null) {
                return ImageIO.read(new ByteArrayInputStream(res.body()));
            }
        } catch (Exception ignored) {
            // graceful null fallback
        }
        return null;
    }

    private float[] extractVisualFeatures(BufferedImage src) {
        int size = 64;
        BufferedImage resized = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = resized.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(src, 0, 0, size, size, null);
        g.dispose();

        float[] vec = new float[FEATURE_LEN];
        int cellSize = size / GRID_SIZE;
        double[] gridR = new double[GRID_SIZE * GRID_SIZE];
        double[] gridG = new double[GRID_SIZE * GRID_SIZE];
        double[] gridB = new double[GRID_SIZE * GRID_SIZE];
        int pixelsPerCell = cellSize * cellSize;

        double[] hueHist = new double[HUE_BINS];
        double[] satHist = new double[SAT_BINS];
        double[] valHist = new double[VAL_BINS];
        float[] hsb = new float[3];

        for (int y = 0; y < size; y++) {
            int gy = Math.min(GRID_SIZE - 1, y / cellSize);
            for (int x = 0; x < size; x++) {
                int gx = Math.min(GRID_SIZE - 1, x / cellSize);
                int rgb = resized.getRGB(x, y);
                int r = (rgb >> 16) & 0xFF;
                int gr = (rgb >> 8) & 0xFF;
                int b = rgb & 0xFF;

                int cellIdx = gy * GRID_SIZE + gx;
                gridR[cellIdx] += r / 255.0;
                gridG[cellIdx] += gr / 255.0;
                gridB[cellIdx] += b / 255.0;

                Color.RGBtoHSB(r, gr, b, hsb);
                int hBin = Math.min(HUE_BINS - 1, (int) (hsb[0] * HUE_BINS));
                int sBin = Math.min(SAT_BINS - 1, (int) (hsb[1] * SAT_BINS));
                int vBin = Math.min(VAL_BINS - 1, (int) (hsb[2] * VAL_BINS));
                hueHist[hBin] += 1.0;
                satHist[sBin] += 1.0;
                valHist[vBin] += 1.0;
            }
        }

        int idx = 0;
        for (int c = 0; c < GRID_SIZE * GRID_SIZE; c++) {
            vec[idx++] = (float) (gridR[c] / pixelsPerCell) * 0.85f;
            vec[idx++] = (float) (gridG[c] / pixelsPerCell) * 0.85f;
            vec[idx++] = (float) (gridB[c] / pixelsPerCell) * 0.85f;
        }
        double totalPixels = size * (double) size;
        for (int i = 0; i < HUE_BINS; i++) vec[idx++] = (float) (hueHist[i] / totalPixels) * 1.6f;
        for (int i = 0; i < SAT_BINS; i++) vec[idx++] = (float) (satHist[i] / totalPixels) * 1.2f;
        for (int i = 0; i < VAL_BINS; i++) vec[idx++] = (float) (valHist[i] / totalPixels) * 1.2f;

        return vec;
    }

    private String detectDominantColorName(BufferedImage src) {
        long rSum = 0, gSum = 0, bSum = 0, count = 0;
        int w = src.getWidth(), h = src.getHeight();
        int stepX = Math.max(1, w / 24);
        int stepY = Math.max(1, h / 24);
        // Emphasize center 60% of photo where product sits
        for (int y = h / 5; y < (h * 4) / 5; y += stepY) {
            for (int x = w / 5; x < (w * 4) / 5; x += stepX) {
                int rgb = src.getRGB(x, y);
                rSum += (rgb >> 16) & 0xFF;
                gSum += (rgb >> 8) & 0xFF;
                bSum += rgb & 0xFF;
                count++;
            }
        }
        if (count == 0) return "Balanced Tone";
        int r = (int) (rSum / count);
        int g = (int) (gSum / count);
        int b = (int) (bSum / count);
        float[] hsb = Color.RGBtoHSB(r, g, b, null);

        if (hsb[2] < 0.22f) return "Obsidian Black";
        if (hsb[1] < 0.14f && hsb[2] > 0.78f) return "Crisp White";
        if (hsb[1] < 0.16f) return "Metallic Grey";
        float deg = hsb[0] * 360f;
        if (deg < 18 || deg >= 340) return "Crimson Red";
        if (deg < 48) return "Warm Amber / Brown";
        if (deg < 80) return "Golden / Olive";
        if (deg < 165) return "Forest Green";
        if (deg < 255) return "Cobalt / Denim Blue";
        return "Plum / Rose";
    }

    private double cosineSimilarity(float[] a, float[] b) {
        double dot = 0, na = 0, nb = 0;
        for (int i = 0; i < Math.min(a.length, b.length); i++) {
            dot += a[i] * b[i];
            na += a[i] * a[i];
            nb += b[i] * b[i];
        }
        if (na == 0 || nb == 0) return 0;
        return dot / (Math.sqrt(na) * Math.sqrt(nb));
    }

    private double computeSemanticMatch(Product p, List<String> tokens) {
        if (tokens.isEmpty()) return 0;
        String haystack = (p.getName() + " " + p.getBrand() + " " + p.getCategory() + " "
                + (p.getDescription() != null ? p.getDescription() : "") + " "
                + (p.getHighlights() != null ? p.getHighlights() : "")).toLowerCase();
        int hits = 0;
        for (String tok : tokens) {
            if (haystack.contains(tok)) hits++;
        }
        return Math.min(1.0, (double) hits / Math.min(tokens.size(), 3));
    }

    private List<String> tokenize(String raw) {
        String cleaned = raw.replaceAll("\\.[a-zA-Z0-9]{2,5}$", "")
                .replaceAll("[^a-zA-Z0-9\\s]", " ")
                .toLowerCase();
        Set<String> ignore = Set.of("img", "image", "photo", "screenshot", "whatsapp", "download", "pic", "jpg", "png", "jpeg", "webp", "the", "and", "for", "with");
        List<String> tokens = new ArrayList<>();
        for (String part : cleaned.split("\\s+")) {
            if (part.length() >= 3 && !ignore.contains(part)) {
                tokens.add(part);
            }
        }
        return tokens;
    }

    private String tryVisionLabel(String imageSource) {
        try {
            Map<String, Object> payload = Map.of(
                    "model", "Qwen/Qwen2.5-VL-7B-Instruct",
                    "max_tokens", 30,
                    "messages", List.of(Map.of(
                            "role", "user",
                            "content", List.of(
                                    Map.of("type", "text", "text", "Identify the main shopping product and color in 4 keywords only."),
                                    Map.of("type", "image_url", "image_url", Map.of("url", imageSource))
                            )
                    ))
            );
            String json = objectMapper.writeValueAsString(payload);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(hfUrl))
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "Bearer " + hfToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(res.body());
                return root.path("choices").path(0).path("message").path("content").asText("").trim();
            }
        } catch (Exception ignored) {
            // fallback cleanly to ImageIO visual engine
        }
        return null;
    }

    private record CachedSignature(String url, float[] vector) {}
    private record ScoredMatch(Product product, double score, int matchPercent) {}
}
