package com.cts.loanservice.service;

import com.cts.loanservice.client.AccountLoanProfileClient;
import com.cts.loanservice.client.TransactionLoanMetricsClient;
import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanType;
import com.cts.loanservice.dto.request.ApplyLoanRequest;
import com.cts.loanservice.policy.CollateralPolicy;
import com.cts.loanservice.policy.EmiCalculator;
import com.cts.loanservice.policy.InterestRatePolicy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Composes a fully-populated {@link LoanApplication} from:
 *   - the narrow customer-supplied {@link ApplyLoanRequest}
 *   - the loan-profile from account-service
 *   - the loan-metrics from transaction-service
 *   - server-owned policy values (interest rate, EMI, collateral threshold)
 *
 * Customer input never reaches policy fields. Snapshot fields are populated
 * exclusively from the internal service calls.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LoanApplicationAggregator {

    private final AccountLoanProfileClient accountLoanProfileClient;
    private final TransactionLoanMetricsClient transactionLoanMetricsClient;
    private final InterestRatePolicy interestRatePolicy;
    private final EmiCalculator emiCalculator;
    private final CollateralPolicy collateralPolicy;

    /**
     * Build (but do not persist) a LoanApplication ready for the rule engine.
     * Returned object has all server-derived fields populated.
     */
    public LoanApplication assemble(ApplyLoanRequest request, String customerId, String branchId) {

        Long accountIdLong = parseAccountId(request.getAccountId());
        var profileResp = accountLoanProfileClient.getLoanProfile(accountIdLong);
        var profile = profileResp != null ? profileResp.data : null;
        if (profile == null) {
            throw new IllegalStateException("Account loan profile unavailable for accountId=" + accountIdLong);
        }

        boolean isSalary = "SALARY".equalsIgnoreCase(profile.accountType);

        // Use the customer-selected loan purpose when provided; fall back to account-type inference.
        LoanType loanType;
        if (request.getLoanType() != null) {
            loanType = request.getLoanType();
        } else {
            loanType = isSalary ? LoanType.SALARY_UNSECURED : LoanType.SECURED_COLLATERAL;
        }

        // Account-eligibility rule: SALARY_UNSECURED can only be applied for from a SALARY account.
        if (loanType == LoanType.SALARY_UNSECURED && !isSalary) {
            throw new IllegalArgumentException(
                    "Salary Unsecured Loan can only be applied for from a SALARY account.");
        }

        // STUDY_LOAN uses the salary/unsecured evaluation path; others use collateral path.
        boolean isSalaryPath = (loanType == LoanType.SALARY_UNSECURED || loanType == LoanType.STUDY_LOAN);
        validateCustomerInputAgainstAccountType(request, isSalaryPath);

        LoanApplication loan = new LoanApplication();
        loan.setCustomerId(customerId);
        loan.setBranchId(branchId);
        loan.setLoanAmount(request.getLoanAmount());
        loan.setLoanTenureMonths(request.getLoanTenureMonths());
        loan.setLoanType(loanType);
        loan.setEvaluationAccountId(request.getAccountId());
        loan.setDisbursementAccountId(request.getAccountId());
        loan.setRepaymentAccountId(request.getAccountId());
        loan.setCreatedBy(customerId);

        // Server-derived pricing — customer never supplies these.
        BigDecimal rate = interestRatePolicy.rateFor(loanType, request.getLoanTenureMonths());
        BigDecimal emi = emiCalculator.computeEmi(request.getLoanAmount(), rate, request.getLoanTenureMonths());
        loan.setInterestRate(rate);
        loan.setEmiAmount(emi);

        if (isSalaryPath) {
            populateSalarySnapshots(loan, profile, accountIdLong);
        } else {
            attachCollateral(loan, request);
        }

        return loan;
    }

    /**
     * Re-pull metrics for an existing loan (e.g. after a bounce signal) and
     * refresh the snapshot fields in place. Does not change loanAmount,
     * tenure, rate or EMI — those are fixed at application time.
     */
    public void refreshSnapshots(LoanApplication loan) {
        if (loan.getLoanType() != LoanType.SALARY_UNSECURED) {
            return; // collateral-backed loans don't ride on behavioural metrics
        }
        Long accountId = parseAccountId(loan.getEvaluationAccountId());
        var profileResp = accountLoanProfileClient.getLoanProfile(accountId);
        var profile = profileResp != null ? profileResp.data : null;
        if (profile == null) {
            log.warn("Refresh aborted — loan-profile unavailable for accountId={}", accountId);
            return;
        }
        populateSalarySnapshots(loan, profile, accountId);
        loan.setUpdatedAt(LocalDateTime.now());
    }

    private void populateSalarySnapshots(
            LoanApplication loan,
            AccountLoanProfileClient.AccountLoanProfileDto profile,
            Long accountId
    ) {
        TransactionLoanMetricsClient.AccountLoanMetricsDto metrics;
        try {
            metrics = transactionLoanMetricsClient.getLoanMetrics(accountId);
        } catch (Exception e) {
            log.warn("Transaction loan-metrics unavailable for accountId={} — proceeding with zeros: {}",
                    accountId, e.getMessage());
            metrics = null;
        }

        loan.setSnapshotMonthlyIncome(profile.monthlySalaryCredit != null
                ? profile.monthlySalaryCredit : BigDecimal.ZERO);
        loan.setSnapshotAvgMonthlyBalance(profile.avgMonthlyBalance != null
                ? profile.avgMonthlyBalance : BigDecimal.ZERO);
        loan.setSnapshotAccountAgeMonths(profile.accountAgeMonths);
        loan.setSnapshotSalaryConsistencyScore(profile.salaryCreditConsistencyMonths);
        loan.setSnapshotLowBalanceDays(profile.lowBalanceDays);

        if (metrics != null) {
            loan.setSnapshotExistingEmiTotal(metrics.emiObligation != null
                    ? metrics.emiObligation : BigDecimal.ZERO);
            loan.setSnapshotSalaryVariance(metrics.cashInflowVariance != null
                    ? metrics.cashInflowVariance : BigDecimal.ZERO);
            loan.setSnapshotBounceCount(metrics.bounceCount);
            loan.setSnapshotMaxBounceStreak(metrics.maxBounceStreak);
            loan.setSnapshotInflowVariance(metrics.cashInflowVariance);
        } else {
            loan.setSnapshotExistingEmiTotal(BigDecimal.ZERO);
            loan.setSnapshotSalaryVariance(BigDecimal.ZERO);
            loan.setSnapshotBounceCount(0);
            loan.setSnapshotMaxBounceStreak(0);
            loan.setSnapshotInflowVariance(BigDecimal.ZERO);
        }
    }

    private void attachCollateral(LoanApplication loan, ApplyLoanRequest request) {
        Collateral collateral = new Collateral();
        collateral.setCollateralType(request.getCollateralType());
        collateral.setCollateralValue(request.getDeclaredCollateralValue());
        collateral.setCollateralThreshold(collateralPolicy.thresholdFor(request.getCollateralType()));
        collateral.setOwnershipVerified(false);
        collateral.setLoanApplication(loan);
        loan.setCollateral(collateral);
    }

    private void validateCustomerInputAgainstAccountType(ApplyLoanRequest request, boolean isSalary) {
        if (isSalary) {
            if (request.getCollateralType() != null || request.getDeclaredCollateralValue() != null) {
                throw new IllegalArgumentException(
                        "LOAN_INPUT_FORBIDDEN_FOR_SALARY: collateral fields must not be sent for SALARY accounts");
            }
            return;
        }
        if (request.getCollateralType() == null || request.getDeclaredCollateralValue() == null) {
            throw new IllegalArgumentException(
                    "collateralType and declaredCollateralValue are required for non-SALARY accounts");
        }
    }

    private Long parseAccountId(String accountId) {
        try {
            return Long.parseLong(accountId);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("accountId must be numeric: " + accountId);
        }
    }
}
