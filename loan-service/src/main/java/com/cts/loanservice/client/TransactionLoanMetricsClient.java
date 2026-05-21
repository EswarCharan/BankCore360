package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

/**
 * Reads loan-relevant behavioural metrics for an account from
 * transaction-service. Internal endpoint — never reachable via the API gateway.
 */
@FeignClient(name = "transaction-service", contextId = "transaction-loan-metrics-client")
public interface TransactionLoanMetricsClient {

    @GetMapping("/transactions/internal/accounts/{accountId}/loan-metrics")
    AccountLoanMetricsDto getLoanMetrics(@PathVariable("accountId") Long accountId);

    class AccountLoanMetricsDto {
        public Long accountId;
        public BigDecimal avgMonthlyDebit;
        public BigDecimal emiObligation;
        public Integer bounceCount;
        public Integer maxBounceStreak;
        public BigDecimal cashInflowVariance;
        public LocalDateTime lastBounceDate;
        public Instant metricsAsOf;
    }
}
