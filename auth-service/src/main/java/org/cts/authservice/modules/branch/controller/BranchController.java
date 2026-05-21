package org.cts.authservice.modules.branch.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.branch.dto.BranchRequest;
import org.cts.authservice.modules.branch.dto.BranchResponse;
import org.cts.authservice.modules.branch.service.BranchService;
import org.cts.authservice.modules.utils.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST Controller for branch management operations.
 * All operations require ADMIN role.
 */
@Slf4j
@RestController
@RequestMapping("/branches")
@RequiredArgsConstructor
@Tag(name = "Branch Management", description = "CRUD operations for bank branches")
public class BranchController {

    private final BranchService branchService;

    /**
     * Create a new branch (ADMIN only).
     *
     * @param request branch creation request
     * @return ResponseEntity with created branch details
     */
    @Operation(summary = "Create a new branch", description = "Admin-only endpoint to create a new bank branch")
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BranchResponse>> createBranch(
            @Valid @RequestBody BranchRequest request) {
        log.info("POST /branches — code: {}", request.getCode());
        BranchResponse response = branchService.createBranch(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Branch created successfully", response));
    }

    /**
     * Retrieve all branches (ADMIN only).
     *
     * @return ResponseEntity with list of all branches
     */
    @Operation(summary = "Get all branches", description = "Admin-only endpoint to retrieve all branches")
    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<BranchResponse>>> getAllBranches() {
        log.info("GET /branches");
        return ResponseEntity.ok(ApiResponse.success("Branches retrieved", branchService.getAllBranches()));
    }

    /**
     * Retrieve only active branches (ADMIN only).
     *
     * @return ResponseEntity with list of active branches
     */
    @Operation(summary = "Get active branches only", description = "Returns active branches; readable by any authenticated user for dropdown population")
    @GetMapping("/active")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<BranchResponse>>> getActiveBranches() {
        log.info("GET /branches/active");
        return ResponseEntity.ok(ApiResponse.success("Active branches retrieved", branchService.getActiveBranches()));
    }

    /**
     * Retrieve a specific branch by ID (ADMIN only).
     *
     * @param branchId the branch ID
     * @return ResponseEntity with branch details
     */
    @Operation(summary = "Get branch by ID", description = "Admin-only endpoint to retrieve a branch by its ID")
    @GetMapping("/{branchId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BranchResponse>> getBranchById(@PathVariable Long branchId) {
        log.info("GET /branches/{}", branchId);
        return ResponseEntity.ok(ApiResponse.success("Branch retrieved", branchService.getBranchById(branchId)));
    }

    /**
     * Update branch details (ADMIN only).
     *
     * @param branchId the branch ID
     * @param request  updated branch details
     * @return ResponseEntity with updated branch details
     */
    @Operation(summary = "Update branch details", description = "Admin-only endpoint to update branch information")
    @PutMapping("/{branchId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BranchResponse>> updateBranch(
            @PathVariable Long branchId,
            @Valid @RequestBody BranchRequest request) {
        log.info("PUT /branches/{}", branchId);
        return ResponseEntity.ok(ApiResponse.success("Branch updated", branchService.updateBranch(branchId, request)));
    }

    /**
     * Internal branch existence check (service-to-service).
     * Used by transaction-service / account-service to validate FKs.
     */
    @Operation(summary = "Branch exists check (internal)", description = "Service-to-service lookup. No role check.")
    @GetMapping("/internal/{branchId}/exists")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> branchExistsInternal(@PathVariable Long branchId) {
        log.info("GET /branches/internal/{}/exists", branchId);
        return ResponseEntity.ok(branchService.branchExists(branchId));
    }

    /**
     * Internal branch lookup (service-to-service).
     */
    @Operation(summary = "Get branch by id (internal)", description = "Service-to-service lookup. No role check.")
    @GetMapping("/internal/{branchId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<BranchResponse>> getBranchByIdInternal(@PathVariable Long branchId) {
        log.info("GET /branches/internal/{}", branchId);
        return ResponseEntity.ok(ApiResponse.success("Branch retrieved", branchService.getBranchById(branchId)));
    }

    /**
     * Deactivate a branch (ADMIN only).
     *
     * @param branchId the branch ID
     * @return ResponseEntity with success message
     */
    @Operation(summary = "Deactivate a branch", description = "Admin-only endpoint to deactivate a branch")
    @DeleteMapping("/{branchId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> deactivateBranch(@PathVariable Long branchId) {
        log.info("DELETE /branches/{}", branchId);
        branchService.deactivateBranch(branchId);
        return ResponseEntity.ok(ApiResponse.success("Branch deactivated successfully", "Branch ID: " + branchId));
    }
}

