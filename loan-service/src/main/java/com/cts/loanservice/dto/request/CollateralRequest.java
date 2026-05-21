package com.cts.loanservice.dto.request;

import com.cts.loanservice.domain.enums.CollateralType;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * CSR-supplied collateral details.
 *
 * collateralThreshold is intentionally absent — it is policy data owned by the
 * loan service and looked up server-side from {@code CollateralPolicy}.
 */
@Getter
@Setter
public class CollateralRequest {

    @NotNull
    @Enumerated(EnumType.STRING)
    private CollateralType collateralType;

    @NotNull
    @Enumerated(EnumType.STRING)
    private BigDecimal collateralValue;
}
