package org.cts.authservice.modules.auth.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.auth.dto.LoginRequest;
import org.cts.authservice.modules.auth.dto.LoginResponse;
import org.cts.authservice.modules.auth.dto.RegisterRequest;
import org.cts.authservice.modules.auth.service.AuthService;
import org.cts.authservice.modules.user.entity.User;
import org.cts.authservice.modules.utils.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Login and staff registration APIs")
public class AuthController {

    private final AuthService authService;

    // ── POST /auth/login ────────────────────────────────────────────

    @Operation(summary = "Login", description = "Authenticate with email and password to receive a JWT token.")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request) {

        log.info("POST /auth/login — email: {}", request.getEmail());
        LoginResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.success("Login successful", response));
    }

    // ── POST /auth/register ─────────────────────────────────────────

    @Operation(
            summary = "Register staff user",
            description = "Admin-only endpoint to register CSR, Loan Manager, Branch Manager, or Compliance Officer.")
    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> registerStaff(
            @Valid @RequestBody RegisterRequest request) {

        log.info("POST /auth/register — email: {}, role: {}", request.getEmail(), request.getRole());
        User user = authService.registerStaff(request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Staff user registered successfully",
                        "User ID: " + user.getId()));
    }
}
