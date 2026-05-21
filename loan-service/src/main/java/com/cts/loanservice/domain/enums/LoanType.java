package com.cts.loanservice.domain.enums;

public enum LoanType {

    /** Salary-based unsecured loan. Eligibility based on income and account behavior. */
    SALARY_UNSECURED,

    /** Collateral-backed secured loan. Eligibility based on collateral value. */
    SECURED_COLLATERAL,

    /** Vehicle/car purchase loan. Requires vehicle as collateral. */
    CAR_LOAN,

    /** Home/property purchase loan. Requires property as collateral. */
    HOME_LOAN,

    /** Education/study loan. Assessed on income or guarantor basis. */
    STUDY_LOAN
}