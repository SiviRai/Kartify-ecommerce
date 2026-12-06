package com.kartify.ecommerce.controller;

import com.kartify.ecommerce.filter.AuthenticationFilter;
import com.kartify.ecommerce.exception.ApiException;
import com.kartify.ecommerce.model.DeliveryAddress;
import com.kartify.ecommerce.model.User;
import com.kartify.ecommerce.repository.DeliveryAddressRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/addresses")
public class AddressController {

    private final DeliveryAddressRepository addressRepository;

    public AddressController(DeliveryAddressRepository addressRepository) {
        this.addressRepository = addressRepository;
    }

    @GetMapping
    public List<DeliveryAddress> listAddresses(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        return addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(user.getUserId());
    }

    @PostMapping
    @Transactional
    public DeliveryAddress addAddress(HttpServletRequest request, @RequestBody Map<String, Object> body) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        String recipientName = str(body.get("recipientName"));
        String phone = str(body.get("phone"));
        String addressLine = str(body.get("addressLine"));
        String city = str(body.get("city"));
        String state = str(body.get("state"));
        String pincode = str(body.get("pincode"));

        if (recipientName.isBlank() || phone.isBlank() || addressLine.isBlank()
                || city.isBlank() || state.isBlank() || pincode.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "All address fields are required.");
        }

        boolean makeDefault = Boolean.TRUE.equals(body.get("isDefault"))
                || addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(user.getUserId()).isEmpty();

        if (makeDefault) {
            clearDefaults(user.getUserId());
        }

        DeliveryAddress address = new DeliveryAddress();
        address.setUser(user);
        address.setRecipientName(recipientName);
        address.setPhone(phone);
        address.setAddressLine(addressLine);
        address.setLandmark(str(body.get("landmark")));
        address.setCity(city);
        address.setState(state);
        address.setPincode(pincode);
        String type = str(body.get("addressType"));
        address.setAddressType(type.isBlank() ? "Home" : type);
        address.setDefault(makeDefault);
        return addressRepository.save(address);
    }

    @PatchMapping("/{id}/default")
    @Transactional
    public List<DeliveryAddress> setDefault(HttpServletRequest request, @PathVariable Integer id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        DeliveryAddress target = addressRepository.findByIdAndUserUserId(id, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Address not found."));
        clearDefaults(user.getUserId());
        target.setDefault(true);
        addressRepository.save(target);
        return addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(user.getUserId());
    }

    @DeleteMapping("/{id}")
    @Transactional
    public Map<String, String> deleteAddress(HttpServletRequest request, @PathVariable Integer id) {
        User user = (User) request.getAttribute(AuthenticationFilter.ATTR_USER);
        DeliveryAddress target = addressRepository.findByIdAndUserUserId(id, user.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Address not found."));
        addressRepository.delete(target);
        return Map.of("message", "Address removed");
    }

    private void clearDefaults(Integer userId) {
        List<DeliveryAddress> existing = addressRepository.findByUserUserIdOrderByIsDefaultDescIdDesc(userId);
        for (DeliveryAddress a : existing) {
            if (a.isDefault()) {
                a.setDefault(false);
                addressRepository.save(a);
            }
        }
    }

    private String str(Object o) {
        return o != null ? o.toString().trim() : "";
    }
}
