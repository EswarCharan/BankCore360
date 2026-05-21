package com.cts.loanservice.policy;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Standard amortization-formula EMI. Server is the sole authority for this
 * number — customers cannot supply it on the application request.
 */
@Component
public class EmiCalculator {

    public BigDecimal computeEmi(BigDecimal principal, BigDecimal annualRatePercent, int tenureMonths) {
        if (principal == null || annualRatePercent == null || tenureMonths <= 0) {
            throw new IllegalArgumentException("principal, rate and tenure must be positive");
        }
        double p = principal.doubleValue();
        double r = annualRatePercent.doubleValue() / 12.0 / 100.0;
        double n = tenureMonths;

        double emi = r == 0
                ? p / n
                : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

        return BigDecimal.valueOf(emi).setScale(2, RoundingMode.HALF_UP);
    }
}
