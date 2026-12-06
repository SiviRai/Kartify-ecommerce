package com.kartify.ecommerce.admincontrollers;

import com.kartify.ecommerce.adminservices.AdminUserService;
import com.kartify.ecommerce.dto.UserResponse;
import com.kartify.ecommerce.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/admin/user", "/api/admin/user"})
public class AdminUserController {

    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping("/getbyid")
    public UserResponse getUserById(
            @RequestParam(required = false) Integer userId,
            @RequestParam(required = false) Integer id) {
        Integer resolved = userId != null ? userId : id;
        if (resolved == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "User ID is required.");
        }
        return adminUserService.getUserById(resolved);
    }

    @GetMapping("/{userId}")
    public UserResponse getUserByPath(@PathVariable Integer userId) {
        return adminUserService.getUserById(userId);
    }

    @PutMapping("/modify")
    public UserResponse modifyUserPut(@RequestBody Map<String, Object> body) {
        return adminUserService.modifyUser(body);
    }

    @PatchMapping("/modify")
    public UserResponse modifyUserPatch(@RequestBody Map<String, Object> body) {
        return adminUserService.modifyUser(body);
    }

    @PostMapping("/modify")
    public UserResponse modifyUserPost(@RequestBody Map<String, Object> body) {
        return adminUserService.modifyUser(body);
    }
}
