package com.cts.loanservice.dto.response;

import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.enums.CollateralType;
import lombok.Data;

import java.math.BigDecimal;

/**
 * CSR-facing projection of a Collateral row.
 *
 * Deliberately omits collateralThreshold — that value is backend-owned policy
 * data and must not be visible or editable by CSRs.
 */
@Data
public class CsrCollateralResponse {

    private CollateralType collateralType;
    private BigDecimal collateralValue;
    private Boolean ownershipVerified;

    public static CsrCollateralResponse from(Collateral c) {
        CsrCollateralResponse r = new CsrCollateralResponse();
        r.collateralType = c.getCollateralType();
        r.collateralValue = c.getCollateralValue();
        r.ownershipVerified = c.getOwnershipVerified();
        return r;
    }
}
