package com.cts.loanservice.controller;

import com.cts.loanservice.service.LoanRiskRecomputeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Service-to-service endpoints for the loan module. Not customer-facing.
 * The gateway has no /loans/internal/** route, so these URLs are reachable
 * only from inside the cluster.
 */
@Slf4j
@RestController
@RequestMapping("/loans/internal")
@RequiredArgsConstructor
@Tag(name = "Loans (Internal)", description = "Service-to-service endpoints, not exposed via the gateway")
public class LoanInternalController {

    private final LoanRiskRecomputeService recomputeService;

    @Operation(summary = "Recompute risk for an account's active loans",
               description = "Triggered by transaction-service when bounce/risk signals change.")
    @PostMapping("/recompute")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> recompute(@RequestBody Map<String, Object> body) {
        Object accountIdRaw = body.get("accountId");
        if (accountIdRaw == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "accountId is required"));
        }
        String accountId = accountIdRaw.toString();
        String reason = body.getOrDefault("reason", "UNKNOWN").toString();
        log.info("Risk recompute requested — accountId={}, reason={}", accountId, reason);
        int affected = recomputeService.recomputeForAccount(accountId, reason);
        return ResponseEntity.ok(Map.of(
                "accountId", accountId,
                "loansEvaluated", affected,
                "reason", reason
        ));
    }
}
