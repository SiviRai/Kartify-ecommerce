package com.kartify.ecommerce.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kartify.ecommerce.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class RazorpayClientService {

    private static final String RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders";

    private final String keyId;
    private final String keySecret;
    private final String currency;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RazorpayClientService(
            @Value("${razorpay.key.id:}") String keyId,
            @Value("${razorpay.key.secret:}") String keySecret,
            @Value("${razorpay.currency:INR}") String currency,
            ObjectMapper objectMapper) {
        this.keyId = keyId != null ? keyId.trim() : "";
        this.keySecret = keySecret != null ? keySecret.trim() : "";
        this.currency = (currency != null && !currency.isBlank()) ? currency.trim().toUpperCase() : "INR";
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public String getPublicKeyId() {
        ensureTestModeConfigured();
        return keyId;
    }

    public String getCurrency() {
        return currency;
    }

    public void ensureTestModeConfigured() {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Razorpay Test Mode credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
            );
        }
        if (!keyId.startsWith("rzp_test_")) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "Only Razorpay Test Mode keys (rzp_test_*) are permitted in this environment."
            );
        }
    }

    public JsonNode createRazorpayOrder(long amountInPaise, String receipt, Map<String, String> notes) {
        ensureTestModeConfigured();
        if (amountInPaise <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment amount must be greater than zero.");
        }

        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("amount", amountInPaise);
            payload.put("currency", currency);
            payload.put("receipt", receipt);
            if (notes != null && !notes.isEmpty()) {
                payload.put("notes", notes);
            }

            String jsonBody = objectMapper.writeValueAsString(payload);
            String basicAuth = Base64.getEncoder()
                    .encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(RAZORPAY_ORDERS_URL))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body() != null && !response.body().isBlank() ? response.body() : "{}");

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                String razorpayMsg = root.path("error").path("description").asText("");
                if (razorpayMsg.isBlank()) {
                    razorpayMsg = "Unable to initialize Razorpay payment order. Please try again.";
                }
                throw new ApiException(HttpStatus.BAD_GATEWAY, razorpayMsg);
            }

            if (root.path("id").asText("").isBlank()) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "Invalid response received from Razorpay order service.");
            }
            return root;
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Failed to connect to Razorpay gateway. Please check your network and try again.");
        }
    }

    public boolean verifyPaymentSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        ensureTestModeConfigured();
        if (razorpayOrderId == null || razorpayOrderId.isBlank()
                || razorpayPaymentId == null || razorpayPaymentId.isBlank()
                || razorpaySignature == null || razorpaySignature.isBlank()) {
            return false;
        }
        String computed = computeHmacSha256Hex(razorpayOrderId + "|" + razorpayPaymentId, keySecret);
        return MessageDigest.isEqual(
                computed.getBytes(StandardCharsets.UTF_8),
                razorpaySignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    public String computeHmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(secretKey);
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                String h = Integer.toHexString(0xff & b);
                if (h.length() == 1) {
                    hex.append('0');
                }
                hex.append(h);
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to compute payment signature.");
        }
    }
}
