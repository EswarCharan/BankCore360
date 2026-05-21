package com.cts.loanservice.dto.request;

import com.cts.loanservice.domain.enums.CollateralType;
import com.cts.loanservice.domain.enums.LoanType;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Customer-supplied loan application payload.
 *
 * Contract: the customer can ONLY influence what to borrow, on which account,
 * and (for non-SALARY accounts) what collateral they want to pledge.
 *
 * Every other value — interest rate, EMI, eligibility score, FOIR, risk band,
 * collateral threshold, salary/balance/bounce snapshots — is computed by the
 * loan service from policy tables and from account/transaction services.
 *
 * Any unknown field arriving here is rejected by Jackson
 * (spring.jackson.deserialization.fail-on-unknown-properties=true).
 */
@Getter
@Setter
@Data
public class ApplyLoanRequest {

    @NotBlank(message = "accountId is required")
    private String accountId;

    @NotNull(message = "loanAmount is required")
    @Min(value = 1000, message = "loanAmount must be at least 1000")
    private BigDecimal loanAmount;

    @NotNull(message = "loanTenureMonths is required")
    @Min(value = 1, message = "loanTenureMonths must be at least 1")
    private Integer loanTenureMonths;

    /**
     * Optional: customer-selected loan purpose (CAR_LOAN, HOME_LOAN, STUDY_LOAN).
     * When absent the service infers SALARY_UNSECURED or SECURED_COLLATERAL from account type.
     */

    @Enumerated(EnumType.STRING)
    private LoanType loanType;

    /**
     * Required ONLY when the account resolves to a non-SALARY type.
     * Rejected by the service when the account is SALARY.
     */
    @Enumerated(EnumType.STRING)
    private CollateralType collateralType;

    /**
     * Customer-declared value of the pledged asset. Used together with the
     * server-side threshold for that {@link CollateralType} to compute the
     * eligible loan amount. The threshold is NEVER customer-supplied.
     */

    private BigDecimal declaredCollateralValue;
}
