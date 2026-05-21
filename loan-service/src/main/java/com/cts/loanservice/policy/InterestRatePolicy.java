package com.cts.loanservice.policy;

import com.cts.loanservice.domain.enums.LoanType;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

/**
 * Server-side interest-rate lookup. Customers cannot influence the rate.
 *
 * Bracketed by loan type and tenure for now; promote to a DB-backed
 * versioned policy table once business needs to tweak rates without
 * a redeploy.
 */
@Component
public class InterestRatePolicy {

    public BigDecimal rateFor(LoanType type, int tenureMonths) {
        return switch (type) {
            case SALARY_UNSECURED, STUDY_LOAN -> {
                if (tenureMonths <= 12) yield new BigDecimal("11.50");
                if (tenureMonths <= 36) yield new BigDecimal("12.50");
                yield new BigDecimal("13.75");
            }
            case CAR_LOAN -> {
                if (tenureMonths <= 24) yield new BigDecimal("9.50");
                if (tenureMonths <= 60) yield new BigDecimal("10.25");
                yield new BigDecimal("11.00");
            }
            case HOME_LOAN -> {
                if (tenureMonths <= 60) yield new BigDecimal("8.50");
                if (tenureMonths <= 120) yield new BigDecimal("8.75");
                yield new BigDecimal("9.00");
            }
            default -> {
                // SECURED_COLLATERAL
                if (tenureMonths <= 24) yield new BigDecimal("9.00");
                if (tenureMonths <= 60) yield new BigDecimal("9.75");
                yield new BigDecimal("10.50");
            }
        };
    }
}
