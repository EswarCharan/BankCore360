package org.cts.bankcore360.account.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.common.ApiResponse;
import org.cts.bankcore360.account.dto.AccountLoanProfileDto;
import org.cts.bankcore360.account.dto.AccountLookupResponse;
import org.cts.bankcore360.account.dto.AccountRequest;
import org.cts.bankcore360.account.dto.AccountResponse;
import org.cts.bankcore360.account.dto.BalanceUpdateRequest;
import org.cts.bankcore360.account.dto.BalanceUpdateResponse;
import org.cts.bankcore360.account.service.AccountService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequestMapping("/accounts")
@RequiredArgsConstructor
@Tag(name = "Account Management", description = "Open, view, and manage bank accounts")
public class AccountController {

    private final AccountService accountService;

    @Operation(summary = "Open a new account", description = "Admin, Branch Manager, or CSR opens an account. Customer KYC must be APPROVED.")
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'CSR', 'BRANCH_MANAGER')")
    public ResponseEntity<ApiResponse<AccountResponse>> openAccount(
            @Valid @RequestBody AccountRequest request) {
        log.info("POST /accounts — customerId={}, type={}", request.getCustomerId(), request.getAccountType());
        AccountResponse response = accountService.openAccount(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Account opened successfully", response));
    }

    @Operation(summary = "Get all accounts")
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<ApiResponse<List<AccountResponse>>> getAllAccounts() {
        log.info("GET /accounts");
        return ResponseEntity.ok(ApiResponse.success("Accounts retrieved", accountService.getAllAccounts()));
    }

    @Operation(summary = "Get my accounts", description = "CUSTOMER only. Returns accounts of the logged-in customer resolved from JWT.")
    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ApiResponse<List<AccountResponse>>> getMyAccounts() {
        log.info("GET /accounts/me");
        return ResponseEntity.ok(ApiResponse.success("Your accounts retrieved", accountService.getMyAccounts()));
    }

    @Operation(summary = "Get account by ID")
    @GetMapping("/{accountId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR', 'CUSTOMER')")
    public ResponseEntity<ApiResponse<AccountResponse>> getAccountById(@PathVariable Long accountId) {
        log.info("GET /accounts/{}", accountId);
        return ResponseEntity.ok(ApiResponse.success("Account retrieved", accountService.getAccountById(accountId)));
    }

    @Operation(summary = "Get account by account number")
    @GetMapping("/number/{accountNumber}")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR', 'CUSTOMER')")
    public ResponseEntity<ApiResponse<AccountResponse>> getByAccountNumber(@PathVariable String accountNumber) {
        log.info("GET /accounts/number/{}", accountNumber);
        return ResponseEntity.ok(ApiResponse.success("Account retrieved", accountService.getAccountByNumber(accountNumber)));
    }

    @Operation(summary = "Lookup account by number for transfer",
               description = "Returns minimal account info (id, type, status) for any authenticated user. Used by customers to resolve a destination account number before initiating a transfer.")
    @GetMapping("/lookup/{accountNumber}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<AccountLookupResponse>> lookupByAccountNumber(@PathVariable String accountNumber) {
        log.info("GET /accounts/lookup/{}", accountNumber);
        return ResponseEntity.ok(ApiResponse.success("Account found", accountService.lookupByAccountNumber(accountNumber)));
    }

    @Operation(summary = "Get all accounts for a customer")
    @GetMapping("/customer/{customerId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR', 'CUSTOMER', 'COMPLIANCE_OFFICER')")
    public ResponseEntity<ApiResponse<List<AccountResponse>>> getAccountsByCustomer(@PathVariable Long customerId) {
        log.info("GET /accounts/customer/{}", customerId);
        return ResponseEntity.ok(ApiResponse.success("Customer accounts retrieved",
                accountService.getAccountsByCustomer(customerId)));
    }

    @Operation(summary = "Update account status", description = "Block or close an account. Admin, Branch Manager, or CSR.")
    @PatchMapping("/{accountId}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<ApiResponse<AccountResponse>> updateStatus(
            @PathVariable Long accountId, @RequestParam String status) {
        log.info("PATCH /accounts/{}/status — status={}", accountId, status);
        return ResponseEntity.ok(ApiResponse.success("Account status updated",
                accountService.updateAccountStatus(accountId, status)));
    }

    @Operation(summary = "Get account by ID — internal lookup",
               description = "Service-to-service call. Bypasses customer-ownership check used by /accounts/{id}.")
    @GetMapping("/internal/{accountId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<AccountResponse>> getAccountByIdInternal(@PathVariable Long accountId) {
        log.info("GET /accounts/internal/{}", accountId);
        return ResponseEntity.ok(ApiResponse.success("Account retrieved",
                accountService.getAccountByIdInternal(accountId)));
    }

    @Operation(summary = "Loan profile lookup (internal)",
               description = "Service-to-service call used by loan-service to fetch a loan-relevant projection of the account. Not customer-facing.")
    @GetMapping("/internal/{accountId}/loan-profile")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<AccountLoanProfileDto>> getLoanProfile(@PathVariable Long accountId) {
        log.info("GET /accounts/internal/{}/loan-profile", accountId);
        return ResponseEntity.ok(ApiResponse.success("Loan profile retrieved",
                accountService.getLoanProfile(accountId)));
    }

    @Operation(summary = "Update account balance (internal)",
               description = "Called by the Transaction Service to DEBIT or CREDIT an account. Account must be ACTIVE.")
    @PostMapping("/balance/update")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<BalanceUpdateResponse>> updateBalance(
            @Valid @RequestBody BalanceUpdateRequest request) {
        log.info("POST /accounts/balance/update — accountId={}, type={}, amount={}",
                request.getAccountId(), request.getType(), request.getAmount());
        BalanceUpdateResponse response = accountService.updateBalance(request);
        return ResponseEntity.ok(ApiResponse.success("Balance update processed", response));
    }
}
