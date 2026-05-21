package org.cts.bankcore360.account.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.common.ApiResponse;
import org.cts.bankcore360.account.dto.AccountOpeningRequestResponse;
import org.cts.bankcore360.account.dto.AccountRequest;
import org.cts.bankcore360.account.dto.FullfillRequestDto;
import org.cts.bankcore360.account.dto.RejectrequestDto;
import org.cts.bankcore360.account.service.AccountOpeningService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/account-requests")
@RequiredArgsConstructor
@Tag(name = "Account Opening Requests", description = "Customer submits account type preference → CSR fulfils it")
public class AccountOpeningController {

    private final AccountOpeningService requestService;

    @Operation(summary = "Submit account opening request")
    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<AccountOpeningRequestResponse>> submitRequest(
            @Valid @RequestBody AccountRequest dto) {
        log.info("POST /account-requests — type={}, branchId={}", dto.getAccountType(), dto.getBranchId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Account opening request submitted. A CSR will process it shortly.",
                        requestService.submitRequest(dto)));
    }

    @Operation(summary = "Track my account opening requests")
    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<List<AccountOpeningRequestResponse>>> getMyRequests() {
        log.info("GET /account-requests/my");
        return ResponseEntity.ok(ApiResponse.success(
                "Your account opening requests retrieved", requestService.getMyRequests()));
    }


    //Not implemented

    @Operation(summary = "Cancel my pending request")
    @DeleteMapping("/{requestId}/cancel")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<AccountOpeningRequestResponse>> cancelRequest(
            @PathVariable Long requestId) {
        log.info("DELETE /account-requests/{}/cancel", requestId);
        return ResponseEntity.ok(ApiResponse.success(
                "Request cancelled successfully", requestService.cancelRequest(requestId)));
    }

    @Operation(summary = "Get PENDING requests for a branch (CSR dashboard)")
    @GetMapping("/branch/{branchId}/pending")
    @PreAuthorize("hasAnyRole('CSR', 'BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<AccountOpeningRequestResponse>>> getPendingRequests(
            @PathVariable Long branchId) {
        log.info("GET /account-requests/branch/{}/pending", branchId);
        return ResponseEntity.ok(ApiResponse.success(
                "Pending account opening requests retrieved",
                requestService.getPendingRequestsForBranch(branchId)));
    }

    @Operation(summary = "Get ALL requests for a branch")
    @GetMapping("/branch/{branchId}")
    @PreAuthorize("hasAnyRole('CSR', 'BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<AccountOpeningRequestResponse>>> getAllRequests(
            @PathVariable Long branchId) {
        log.info("GET /account-requests/branch/{}", branchId);
        return ResponseEntity.ok(ApiResponse.success(
                "All account opening requests retrieved",
                requestService.getAllRequestsForBranch(branchId)));
    }

    @Operation(summary = "Fulfil a request — opens the account")
    @PostMapping("/{requestId}/fulfil")
    @PreAuthorize("hasAnyRole('CSR', 'BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<ApiResponse<AccountOpeningRequestResponse>> fulfilRequest(
            @PathVariable Long requestId,
            @RequestBody(required = false) FullfillRequestDto dto) {
        log.info("POST /account-requests/{}/fulfil", requestId);
        if (dto == null) dto = new FullfillRequestDto();
        return ResponseEntity.ok(ApiResponse.success(
                "Account opened successfully. Customer's requested account type has been created.",
                requestService.fulfilRequest(requestId, dto)));
    }

    @Operation(summary = "Reject a request")
    @PostMapping("/{requestId}/reject")
    @PreAuthorize("hasAnyRole('CSR', 'BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<ApiResponse<AccountOpeningRequestResponse>> rejectRequest(
            @PathVariable Long requestId,
            @Valid @RequestBody RejectrequestDto dto) {
        log.info("POST /account-requests/{}/reject", requestId);
        return ResponseEntity.ok(ApiResponse.success("Request rejected",
                requestService.rejectRequest(requestId, dto)));
    }
}
