package com.cts.loanservice.dto.response;

import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.enums.CollateralType;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class CollateralResponse {

    private CollateralType collateralType;
    private BigDecimal collateralValue;
    private BigDecimal collateralThreshold;
    private Boolean ownershipVerified;

    public static CollateralResponse from(Collateral c) {
        CollateralResponse r = new CollateralResponse();
        r.collateralType = c.getCollateralType();
        r.collateralValue = c.getCollateralValue();
        r.collateralThreshold = c.getCollateralThreshold();
        r.ownershipVerified = c.getOwnershipVerified();
        return r;
    }

    /* Getters */
}