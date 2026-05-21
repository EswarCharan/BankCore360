package com.cts.loanservice.domain.enums;

public enum LoanState {

    SUBMITTED,

    COLLATERAL_REJECTED,

    AUTO_APPROVED,
    AUTO_REJECTED,

    NEEDS_REVIEW,

    OFFICER_APPROVED,
    OFFICER_REJECTED,

    DISBURSED,
    CLOSED,

    DEFAULTED
}