package com.cts.loanservice.policy;

import com.cts.loanservice.domain.enums.CollateralType;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Map;

/**
 * LTV (loan-to-value) ceiling per collateral type. Customers and CSRs cannot
 * supply these — they are policy data owned by the loan service.
 */
@Component
public class CollateralPolicy {

    private static final Map<CollateralType, BigDecimal> THRESHOLDS = Map.of(
            CollateralType.FIXED_DEPOSIT, new BigDecimal("0.90"),
            CollateralType.GOLD,          new BigDecimal("0.75"),
            CollateralType.PROPERTY,      new BigDecimal("0.65"),
            CollateralType.SECURITIES,    new BigDecimal("0.50"),
            CollateralType.VEHICLE,       new BigDecimal("0.70")
    );

    public BigDecimal thresholdFor(CollateralType type) {
        BigDecimal t = THRESHOLDS.get(type);
        if (t == null) {
            throw new IllegalStateException("No collateral threshold configured for " + type);
        }
        return t;
    }
}
