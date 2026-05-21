package org.cts.authservice.modules.auth.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.auth.dto.UserResponseDto;
import org.cts.authservice.modules.auth.service.AuthService;
import org.cts.authservice.modules.utils.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Internal API controller for inter-service communication.
 * Not exposed publicly — only accessible from other microservices.
 */
@Slf4j
@RestController
@RequestMapping("/auth/internal")
@RequiredArgsConstructor
public class InternalAuthController {

    private final AuthService authService;

    /**
     * Create a customer user account (internal API for customer-service).
     * Used during customer registration to create a login user.
     *
     * @param payload Map containing email, password, fullName, phoneNumber
     * @return UserResponseDto with user details
     */
    @PostMapping("/create-user")
    public ResponseEntity<ApiResponse<UserResponseDto>> createCustomerUser(
            @RequestBody Map<String, Object> payload) {

        log.info("Internal API call: Creating customer user with email: {}", payload.get("email"));

        UserResponseDto user = authService.createCustomerUser(payload);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Customer user created successfully", user));
    }
}


