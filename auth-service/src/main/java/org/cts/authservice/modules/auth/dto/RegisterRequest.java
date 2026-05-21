package org.cts.authservice.modules.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Data
public class RegisterRequest {
    @NotBlank(message = "Email is required")
    @Email(message = "Must be a valid email address")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;

    /** e.g., CSR, BRANCH_MANAGER — ADMIN role cannot be self-registered */
    private String role;

    /** Branch ID (required for CSR, LOAN_MANAGER, BRANCH_MANAGER) */
    private Long branchId;
}
