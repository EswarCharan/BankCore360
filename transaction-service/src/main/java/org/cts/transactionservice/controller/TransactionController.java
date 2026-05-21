package org.cts.transactionservice.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.cts.transactionservice.dto.request.DepositRequest;
import org.cts.transactionservice.dto.request.TransactionRequest;
import org.cts.transactionservice.dto.response.TransactionResponse;
import org.cts.transactionservice.enums.TransactionType;
import org.cts.transactionservice.service.TransactionService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<TransactionResponse> performTransaction(
            @Valid @RequestBody TransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(transactionService.performTransaction(request));
    }

    @PostMapping("/deposit")
    @PreAuthorize("hasRole('CSR')")
    public ResponseEntity<TransactionResponse> performDeposit(
            @Valid @RequestBody DepositRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(transactionService.performDeposit(request));
    }

    @GetMapping("/account/{accountId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<List<TransactionResponse>> getByAccountId(
            @PathVariable Long accountId) {
        return ResponseEntity.ok(transactionService.getTransactionsByAccountId(accountId));
    }

    // Customer: full history across all accounts (userId from JWT — no accountId needed)
    @GetMapping("/history")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyHistory() {
        return ResponseEntity.ok(transactionService.getMyHistory());
    }

    @GetMapping("/incoming")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyIncoming() {
        return ResponseEntity.ok(transactionService.getMyIncomingTransactions());
    }

    @GetMapping("/outgoing")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyOutgoing() {
        return ResponseEntity.ok(transactionService.getMyOutgoingTransactions());
    }

    @GetMapping("/history/date-range")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyHistoryByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ResponseEntity.ok(transactionService.getMyTransactionsByDateRange(from, to));
    }

    @GetMapping("/history/type")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyHistoryByType(
            @RequestParam TransactionType type) {
        return ResponseEntity.ok(transactionService.getMyTransactionsByType(type));
    }

    // Customer-scoped per-account history. Service layer verifies the JWT user owns the account.
    @GetMapping("/account/{accountId}/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyAccountHistory(
            @PathVariable Long accountId) {
        return ResponseEntity.ok(transactionService.getMyTransactionsByAccountId(accountId));
    }

    @GetMapping("/account/{accountId}/me/incoming")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyAccountIncoming(
            @PathVariable Long accountId) {
        return ResponseEntity.ok(transactionService.getMyIncomingTransactionsByAccountId(accountId));
    }

    @GetMapping("/account/{accountId}/me/outgoing")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyAccountOutgoing(
            @PathVariable Long accountId) {
        return ResponseEntity.ok(transactionService.getMyOutgoingTransactionsByAccountId(accountId));
    }

    @GetMapping("/account/{accountId}/me/date-range")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyAccountHistoryByDateRange(
            @PathVariable Long accountId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ResponseEntity.ok(
                transactionService.getMyTransactionsByAccountIdAndDateRange(accountId, from, to));
    }

    @GetMapping("/account/{accountId}/me/type")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TransactionResponse>> getMyAccountHistoryByType(
            @PathVariable Long accountId,
            @RequestParam TransactionType type) {
        return ResponseEntity.ok(
                transactionService.getMyTransactionsByAccountIdAndType(accountId, type));
    }

    @GetMapping("/reference/{referenceNumber}")
    @PreAuthorize("hasAnyRole('ADMIN', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<List<TransactionResponse>> getByReferenceNumber(
            @PathVariable String referenceNumber) {
        return ResponseEntity.ok(transactionService.getTransactionsByReferenceNumber(referenceNumber));
    }

    @GetMapping("/branch/{branchId}")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<List<TransactionResponse>> getBranchTransactions(
            @PathVariable Long branchId) {
        return ResponseEntity.ok(transactionService.getBranchTransactions(branchId));
    }

    @GetMapping("/branch/{branchId}/incoming")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<List<TransactionResponse>> getBranchIncomingTransactions(
            @PathVariable Long branchId) {
        return ResponseEntity.ok(transactionService.getBranchIncomingTransactions(branchId));
    }

    @GetMapping("/branch/{branchId}/outgoing")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<List<TransactionResponse>> getBranchOutgoingTransactions(
            @PathVariable Long branchId) {
        return ResponseEntity.ok(transactionService.getBranchOutgoingTransactions(branchId));
    }

    @GetMapping("/branch/{branchId}/date-range")
    @PreAuthorize("hasAnyRole('BRANCH_MANAGER', 'ADMIN')")
    public ResponseEntity<List<TransactionResponse>> getBranchHistoryByDateRange(
            @PathVariable Long branchId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ResponseEntity.ok(transactionService.getBranchTransactionsByDateRange(branchId, from, to));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPLIANCE_OFFICER', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<List<TransactionResponse>> getAllTransactions() {
        return ResponseEntity.ok(transactionService.getAllTransactions());
    }

    @GetMapping("/all/date-range")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPLIANCE_OFFICER', 'BRANCH_MANAGER', 'CSR')")
    public ResponseEntity<List<TransactionResponse>> getAllHistoryByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to) {
        return ResponseEntity.ok(transactionService.getAllTransactionsByDateRange(from, to));
    }
}
