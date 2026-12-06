package com.kartify.ecommerce.admincontrollers;

import com.kartify.ecommerce.adminservices.AdminProductService;
import com.kartify.ecommerce.dto.ProductResponse;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.model.User;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/admin/products", "/api/admin/products"})
public class AdminProductController {

    private final AdminProductService adminProductService;

    public AdminProductController(AdminProductService adminProductService) {
        this.adminProductService = adminProductService;
    }

    @PostMapping("/add")
    public ProductResponse addProduct(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User admin = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return adminProductService.addProduct(admin, body);
    }

    @DeleteMapping("/delete")
    public Map<String, Object> deleteProductByQueryOrBody(
            @RequestParam(required = false) Integer productId,
            @RequestBody(required = false) Map<String, Object> body) {
        Integer resolvedId = resolveProductId(productId, body);
        return adminProductService.deleteProduct(resolvedId);
    }

    @PostMapping("/delete")
    public Map<String, Object> deleteProductViaPost(
            @RequestParam(required = false) Integer productId,
            @RequestBody(required = false) Map<String, Object> body) {
        Integer resolvedId = resolveProductId(productId, body);
        return adminProductService.deleteProduct(resolvedId);
    }

    @DeleteMapping("/delete/{productId}")
    public Map<String, Object> deleteProductByPath(@PathVariable Integer productId) {
        return adminProductService.deleteProduct(productId);
    }

    private Integer resolveProductId(Integer paramId, Map<String, Object> body) {
        if (paramId != null) return paramId;
        if (body != null && body.get("productId") != null && !body.get("productId").toString().isBlank()) {
            try {
                return Integer.parseInt(body.get("productId").toString().trim());
            } catch (NumberFormatException ex) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID must be a number.");
            }
        }
        throw new ApiException(HttpStatus.BAD_REQUEST, "Product ID is required.");
    }
}
