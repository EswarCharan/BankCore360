package org.cts.transactionservice.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

/**
 * Behavioral risk metrics for a single account, derived from this service's
 * transaction history. Returned only via the internal endpoint
 *   GET /transactions/internal/accounts/{accountId}/loan-metrics
 * which is reserved for loan-service.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountLoanMetricsDto {

    private Long accountId;

    private BigDecimal avgMonthlyDebit;
    private BigDecimal emiObligation;
    private Integer bounceCount;
    private Integer maxBounceStreak;
    private BigDecimal cashInflowVariance;
    private LocalDateTime lastBounceDate;

    private Instant metricsAsOf;
}
