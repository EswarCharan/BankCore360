package org.cts.bankcore360.account.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Loan-relevant projection of an Account. Returned only to the loan service
 * via the internal endpoint /accounts/internal/{accountId}/loan-profile.
 *
 * Customers never see this DTO; nothing here is customer-supplied.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountLoanProfileDto {

    private Long accountId;
    private Long customerId;
    private String accountType;           // SAVINGS | CURRENT | SALARY
    private Integer accountAgeMonths;
    private BigDecimal avgMonthlyBalance;
    private Boolean overdraftEnabled;

    // Salary-only signals. Null for non-SALARY accounts.
    private BigDecimal monthlySalaryCredit;
    private Integer salaryCreditConsistencyMonths;

    private Integer lowBalanceDays;
    private Instant snapshotAsOf;
}
