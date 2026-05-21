package com.cts.loanservice.rules;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.domain.enums.LoanType;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;

/**
 * Pure rule engine.
 * No database access.
 * No external calls.
 * Deterministic and fully testable.
 */
@Service
public class RuleEngineService {

    /**
     * Entry point called by LoanDecisionService.
     */
    public RuleResult evaluate(LoanApplication loan) {

        return switch (loan.getLoanType()) {
            case SALARY_UNSECURED, STUDY_LOAN -> evaluateSalaryLoan(loan);
            case SECURED_COLLATERAL, CAR_LOAN, HOME_LOAN -> evaluateSecuredLoan(loan);
            default -> throw new IllegalStateException("Unsupported loan type: " + loan.getLoanType());
        };
    }

    /* =========================================================
       SALARY UNSECURED LOAN RULES
       ========================================================= */

    private RuleResult evaluateSalaryLoan(LoanApplication loan) {

        int score = 0;

        BigDecimal income = loan.getSnapshotMonthlyIncome();
        BigDecimal emi = loan.getEmiAmount();
        BigDecimal avgBalance = loan.getSnapshotAvgMonthlyBalance();
        BigDecimal existingEmi = loan.getSnapshotExistingEmiTotal();

        if (existingEmi == null) {
            existingEmi = BigDecimal.ZERO;
        }

        /* -------- Hard Gate: EMI affordability -------- */

        // EMI must be <= 40% of income
        if (income == null ||
                emi.compareTo(income.multiply(BigDecimal.valueOf(0.40))) > 0) {
            return new RuleResult(DecisionType.AUTO_REJECT, 0);
        }

        /* -------- Scoring Rules -------- */

        // Income >= 3x EMI → +30
        if (income.compareTo(emi.multiply(BigDecimal.valueOf(3))) >= 0) {
            score += 30;
        }

        // Avg balance >= 3x EMI → +20
        if (avgBalance != null &&
                avgBalance.compareTo(emi.multiply(BigDecimal.valueOf(3))) >= 0) {
            score += 20;
        }

        // Account age >= 12 months → +20
        if (loan.getSnapshotAccountAgeMonths() != null &&
                loan.getSnapshotAccountAgeMonths() >= 12) {
            score += 20;
        }

        // No existing EMI → +20
        if (existingEmi.compareTo(BigDecimal.ZERO) == 0) {
            score += 20;
        }

        // Salary consistency >= 7 → +10
        if (loan.getSnapshotSalaryConsistencyScore() != null &&
                loan.getSnapshotSalaryConsistencyScore() >= 7) {
            score += 10;
        }

        /* -------- Low Balance Days Penalty -------- */

        Integer lowBalanceDays = loan.getSnapshotLowBalanceDays();
        if (lowBalanceDays != null) {
            if (lowBalanceDays > 7) {
                score -= 20;
            } else if (lowBalanceDays > 3) {
                score -= 10;
            }
        }
        // Bounce Penalties (sourced from transaction-service)

        // Bounce History -> for (1-3 bounces) = score= -10
        //For (>=3 bounces) = score=-20
        Integer bounceCount = loan.getSnapshotBounceCount();
        if (bounceCount != null) {
            if (bounceCount > 3) {
                score -= 20;
            } else if (bounceCount > 0) {
                score -= 10;
            }
        }

        Integer maxStreak = loan.getSnapshotMaxBounceStreak();
        if (maxStreak != null && maxStreak >= 2) {
            score -= 10;
        }

        /* -------- Cash Inflow Variance Penalty -------- */

        BigDecimal inflowVariance = loan.getSnapshotInflowVariance();
        // CV > 0.50 indicates highly unstable income
        if (inflowVariance != null
                && inflowVariance.compareTo(BigDecimal.valueOf(0.50)) > 0) {
            score -= 10;
        }

        /* -------- Decision -------- */

        if (score < 50) {
            return new RuleResult(DecisionType.AUTO_REJECT, score);
        }

        if (score >= 80) {
            return new RuleResult(DecisionType.AUTO_APPROVE, score);
        }

        return new RuleResult(DecisionType.NEEDS_REVIEW, score);
    }

    /* =========================================================
       SECURED COLLATERAL LOAN RULES
       ========================================================= */

    private RuleResult evaluateSecuredLoan(LoanApplication loan) {

        if (loan.getCollateral() == null) {
            return new RuleResult(DecisionType.AUTO_REJECT, 0);
        }

        if (!Boolean.TRUE.equals(loan.getCollateral().getOwnershipVerified())) {
            return new RuleResult(DecisionType.NEEDS_REVIEW, 0);
        }

        BigDecimal allowedAmount =
                loan.getCollateral()
                        .getCollateralValue()
                        .multiply(loan.getCollateral().getCollateralThreshold());

        if (loan.getLoanAmount().compareTo(allowedAmount) <= 0) {
            return new RuleResult(DecisionType.AUTO_APPROVE, 100);
        }

        return new RuleResult(DecisionType.AUTO_REJECT, 0);
    }

    /* =========================================================
       RESULT
       ========================================================= */

    public record RuleResult(DecisionType decision, Integer riskScore) {
    }
}
