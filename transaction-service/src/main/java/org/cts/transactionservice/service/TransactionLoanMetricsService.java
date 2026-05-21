package org.cts.transactionservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.transactionservice.dto.response.AccountLoanMetricsDto;
import org.cts.transactionservice.entity.Transaction;
import org.cts.transactionservice.enums.TransactionStatus;
import org.cts.transactionservice.repository.TransactionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Computes loan-relevant aggregates for a single account on demand.
 * Pure read-side: no writes, no DTOs persisted. Replace with a precomputed
 * projection table when traffic warrants it.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionLoanMetricsService {

    private static final int WINDOW_MONTHS = 6;

    private final TransactionRepository transactionRepository;

    @Transactional(readOnly = true)
    public AccountLoanMetricsDto computeFor(Long accountId) {

        LocalDateTime windowStart = LocalDateTime.now().minusMonths(WINDOW_MONTHS);
        List<Transaction> all = transactionRepository.findAllByAccountId(accountId).stream()
                .filter(t -> t.getCreatedAt() != null && !t.getCreatedAt().isBefore(windowStart))
                .toList();

        List<Transaction> debits = all.stream()
                .filter(t -> accountId.equals(t.getFromAccountId()))
                .toList();

        List<Transaction> bounces = debits.stream()
                .filter(t -> t.getStatus() == TransactionStatus.BOUNCED)
                .sorted(Comparator.comparing(Transaction::getCreatedAt))
                .toList();

        BigDecimal avgMonthlyDebit = avgMonthly(debits);
        BigDecimal emiObligation = detectRecurringEmi(debits);
        BigDecimal cashInflowVariance = inflowVariance(all, accountId);

        int bounceCount = bounces.size();
        int maxBounceStreak = bounceCount == 0 ? 0 : computeMaxStreak(debits);
        LocalDateTime lastBounceDate = bounces.isEmpty() ? null
                : bounces.get(bounces.size() - 1).getCreatedAt();

        return AccountLoanMetricsDto.builder()
                .accountId(accountId)
                .avgMonthlyDebit(avgMonthlyDebit)
                .emiObligation(emiObligation)
                .bounceCount(bounceCount)
                .maxBounceStreak(maxBounceStreak)
                .cashInflowVariance(cashInflowVariance)
                .lastBounceDate(lastBounceDate)
                .metricsAsOf(Instant.now())
                .build();
    }

    private BigDecimal avgMonthly(List<Transaction> txns) {
        if (txns.isEmpty()) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = txns.stream()
                .map(t -> t.getAmount() != null ? t.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return total.divide(BigDecimal.valueOf(WINDOW_MONTHS), 2, RoundingMode.HALF_UP);
    }

    /**
     * Crude recurring-debit detector: cluster successful debits by rounded
     * amount; any amount that recurs at least 3 times in the window is treated
     * as an active EMI. Replace with a proper recurrence-detection algorithm
     * (payee + cadence) when available.
     */
    private BigDecimal detectRecurringEmi(List<Transaction> debits) {
        Map<BigDecimal, Long> counts = debits.stream()
                .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
                .filter(t -> t.getAmount() != null)
                .collect(Collectors.groupingBy(
                        t -> t.getAmount().setScale(0, RoundingMode.HALF_UP),
                        Collectors.counting()));

        return counts.entrySet().stream()
                .filter(e -> e.getValue() >= 3)
                .map(Map.Entry::getKey)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal inflowVariance(List<Transaction> all, Long accountId) {
        List<BigDecimal> credits = all.stream()
                .filter(t -> accountId.equals(t.getToAccountId()))
                .filter(t -> t.getStatus() == TransactionStatus.SUCCESS)
                .map(t -> t.getAmount() != null ? t.getAmount() : BigDecimal.ZERO)
                .toList();
        if (credits.size() < 2) {
            return BigDecimal.ZERO;
        }
        double mean = credits.stream().mapToDouble(BigDecimal::doubleValue).average().orElse(0.0);
        if (mean == 0.0) {
            return BigDecimal.ZERO;
        }
        double variance = credits.stream()
                .mapToDouble(v -> Math.pow(v.doubleValue() - mean, 2))
                .average()
                .orElse(0.0);
        double cv = Math.sqrt(variance) / mean;
        return BigDecimal.valueOf(cv).setScale(4, RoundingMode.HALF_UP);
    }

    private int computeMaxStreak(List<Transaction> debits) {
        List<Transaction> ordered = new ArrayList<>(debits);
        ordered.sort(Comparator.comparing(Transaction::getCreatedAt));
        int max = 0;
        int current = 0;
        for (Transaction t : ordered) {
            if (t.getStatus() == TransactionStatus.BOUNCED) {
                current++;
                max = Math.max(max, current);
            } else {
                current = 0;
            }
        }
        return max;
    }
}
