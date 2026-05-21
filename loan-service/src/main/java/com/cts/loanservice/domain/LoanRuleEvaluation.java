package com.cts.loanservice.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Table(
        name = "loan_rule_evaluation",
        indexes = {
                @Index(name = "idx_rule_eval_loan", columnList = "loan_id")
        }
)
public class LoanRuleEvaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long evaluationId;

    @Column(name = "loan_id", nullable = false)
    private Long loanId;

    @Column(name = "rule_name", nullable = false)
    private String ruleName;

    @Column(name = "rule_input", columnDefinition = "TEXT")
    private String ruleInput;

    @Column(name = "rule_result")
    private String ruleResult;

    @Column(name = "score_contribution")
    private Integer scoreContribution;

    @Column(name = "evaluated_at", nullable = false)
    private LocalDateTime evaluatedAt;

    /* ------------------- JPA Hooks ------------------- */

    @PrePersist
    protected void onCreate() {
        this.evaluatedAt = LocalDateTime.now();
    }

    /* ------------------- Getters & Setters ------------------- */
    // Generate via IDE
}