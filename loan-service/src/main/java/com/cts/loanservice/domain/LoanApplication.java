package com.cts.loanservice.domain;

import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.domain.enums.LoanType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Table(
        name = "loan_application",
        indexes = {
                @Index(name = "idx_loan_customer", columnList = "customer_id"),
                @Index(name = "idx_loan_account", columnList = "repayment_account_id"),
                @Index(name = "idx_loan_state", columnList = "loan_state")
        }
)
public class LoanApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long loanId;

    /* ------------------- Identifiers ------------------- */

    @Column(name = "customer_id", nullable = false)
    private String customerId;

    @Column(name = "branch_id", nullable = false)
    private String branchId;

    /* ------------------- Loan Basics ------------------- */

    @Enumerated(EnumType.STRING)
    @Column(name = "loan_type", nullable = false, length = 50)
    private LoanType loanType;

    @Column(name = "loan_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal loanAmount;

    @Column(name = "loan_tenure_months", nullable = false)
    private Integer loanTenureMonths;

    @Column(name = "interest_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal interestRate;

    @Column(name = "emi_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal emiAmount;

    /* ------------------- Accounts ------------------- */

    @Column(name = "evaluation_account_id", nullable = false)
    private String evaluationAccountId;

    @Column(name = "disbursement_account_id", nullable = false)
    private String disbursementAccountId;

    @Column(name = "repayment_account_id", nullable = false)
    private String repaymentAccountId;

    /* ------------------- Decision & State ------------------- */

    @Enumerated(EnumType.STRING)
    @Column(name = "decision", length = 50)
    private DecisionType decision;

    @Enumerated(EnumType.STRING)
    @Column(name = "loan_state", nullable = false, length = 50)
    private LoanState loanState;

    @Column(name = "risk_score")
    private Integer riskScore;

    /* ------------------- Snapshot Attributes ------------------- */

    @Column(name = "snapshot_monthly_income", precision = 15, scale = 2)
    private BigDecimal snapshotMonthlyIncome;

    @Column(name = "snapshot_avg_monthly_balance", precision = 15, scale = 2)
    private BigDecimal snapshotAvgMonthlyBalance;

    @Column(name = "snapshot_existing_emi_total", precision = 15, scale = 2)
    private BigDecimal snapshotExistingEmiTotal;

    @Column(name = "snapshot_account_age_months")
    private Integer snapshotAccountAgeMonths;

    @Column(name = "snapshot_salary_consistency_score")
    private Integer snapshotSalaryConsistencyScore;

    @Column(name = "snapshot_salary_variance", precision = 5, scale = 2)
    private BigDecimal snapshotSalaryVariance;

    @Column(name = "snapshot_low_balance_days")
    private Integer snapshotLowBalanceDays;

    @Column(name = "snapshot_bounce_count")
    private Integer snapshotBounceCount;

    @Column(name = "snapshot_max_bounce_streak")
    private Integer snapshotMaxBounceStreak;

    @Column(name = "snapshot_inflow_variance", precision = 8, scale = 4)
    private java.math.BigDecimal snapshotInflowVariance;

    /* ------------------- Dates & Audit ------------------- */

    @Column(name = "application_date", nullable = false)
    private LocalDateTime applicationDate;

    @Column(name = "decision_date")
    private LocalDateTime decisionDate;

    @Column(name = "created_by", nullable = false)
    private String createdBy;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /* ------------------- Relationships ------------------- */

    @OneToOne(mappedBy = "loanApplication", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Collateral collateral;

    /* ------------------- JPA Hooks ------------------- */

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.applicationDate = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    /* ------------------- Getters & Setters ------------------- */
    // (Generate via IDE – intentionally omitted here for brevity)
}