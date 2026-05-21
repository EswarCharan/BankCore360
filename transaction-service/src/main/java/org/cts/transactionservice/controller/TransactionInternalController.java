package org.cts.transactionservice.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.transactionservice.dto.response.AccountLoanMetricsDto;
import org.cts.transactionservice.service.TransactionLoanMetricsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Service-to-service endpoints. Not for customer or staff UIs.
 * The gateway intentionally has no /transactions/internal/** route, so these
 * URLs are only reachable from inside the cluster.
 */
@Slf4j
@RestController
@RequestMapping("/transactions/internal")
@RequiredArgsConstructor
@Tag(name = "Transactions (Internal)", description = "Service-to-service endpoints, not exposed via the gateway")
public class TransactionInternalController {

    private final TransactionLoanMetricsService loanMetricsService;

    @Operation(summary = "Loan-risk metrics for an account",
               description = "Called by loan-service to fetch bounce, EMI and inflow metrics needed for eligibility scoring.")
    @GetMapping("/accounts/{accountId}/loan-metrics")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AccountLoanMetricsDto> getLoanMetrics(@PathVariable Long accountId) {
        log.info("GET /transactions/internal/accounts/{}/loan-metrics", accountId);
        return ResponseEntity.ok(loanMetricsService.computeFor(accountId));
    }
}
