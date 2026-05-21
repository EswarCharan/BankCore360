package com.cts.loanservice.service;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.exception.InvalidLoanStateException;
import com.cts.loanservice.notification.NotificationEvent;
import com.cts.loanservice.notification.NotificationEventProducer;
import com.cts.loanservice.rules.RuleEngineService;
import com.cts.loanservice.repository.LoanApplicationRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

@Service
public class LoanDecisionService {

    private final RuleEngineService ruleEngineService;
    private final LoanApplicationRepository loanRepository;
    private final AuditService auditService;
    private final NotificationEventProducer notificationEventProducer;

    public LoanDecisionService(
            RuleEngineService ruleEngineService,
            LoanApplicationRepository loanRepository,
            AuditService auditService,
            NotificationEventProducer notificationEventProducer
    ) {
        this.ruleEngineService = ruleEngineService;
        this.loanRepository = loanRepository;
        this.auditService = auditService;
        this.notificationEventProducer = notificationEventProducer;
    }

    /**
     * Entry point for automatic evaluation right after application.
     */
    @Transactional
    public void evaluateAndDecide(LoanApplication loan) {

        if (loan.getLoanState() != LoanState.SUBMITTED
                && loan.getLoanState() != LoanState.NEEDS_REVIEW) {
            throw new IllegalStateException(
                    "Loan must be in SUBMITTED or NEEDS_REVIEW state for evaluation"
            );
        }

        // 1️⃣ Run rule engine
        RuleEngineService.RuleResult result =
                ruleEngineService.evaluate(loan);

        // 2️⃣ Apply decision
        loan.setDecision(result.decision());
        loan.setRiskScore(result.riskScore());
        loan.setDecisionDate(LocalDateTime.now());

        LoanState previousState = loan.getLoanState();

        switch (result.decision()) {
            case AUTO_APPROVE -> loan.setLoanState(LoanState.AUTO_APPROVED);
            case AUTO_REJECT -> loan.setLoanState(LoanState.AUTO_REJECTED);
            case NEEDS_REVIEW -> loan.setLoanState(LoanState.NEEDS_REVIEW);
            default -> throw new IllegalStateException("Unknown decision");
        }

        // 3️⃣ Persist decision
        loanRepository.save(loan);

        // 4️⃣ Audit decision
        auditService.audit(
                loan.getLoanId(),
                "LOAN_EVALUATED",
                previousState,
                loan.getLoanState(),
                "Decision: " + result.decision()
        );
    }

    /**
     * Used by loan officer for manual approval/rejection.
     */
    @Transactional
    public void officerDecision(
            LoanApplication loan,
            DecisionType decision,
            String remarks
    ) {

        if (loan.getLoanState() != LoanState.NEEDS_REVIEW) {
            throw new InvalidLoanStateException(
                    "Only loans in NEEDS_REVIEW can be manually decided"
            );
        }

        LoanState previousState = loan.getLoanState();

        if (decision == DecisionType.AUTO_APPROVE) {
            loan.setLoanState(LoanState.OFFICER_APPROVED);
        } else if (decision == DecisionType.AUTO_REJECT) {
            loan.setLoanState(LoanState.OFFICER_REJECTED);
        } else {
            throw new IllegalArgumentException(
                    "Invalid officer decision"
            );
        }

        loan.setDecision(decision);
        loan.setDecisionDate(LocalDateTime.now());

        loanRepository.save(loan);

        auditService.audit(
                loan.getLoanId(),
                "OFFICER_DECISION",
                previousState,
                loan.getLoanState(),
                remarks
        );

        publishDecisionEvent(loan, decision);
    }

    /** Fire LOAN_APPROVED / LOAN_REJECTED to the notification topic. */
    private void publishDecisionEvent(LoanApplication loan, DecisionType decision) {
        Long customerIdLong = null;
        try {
            customerIdLong = Long.valueOf(loan.getCustomerId());
        } catch (NumberFormatException ignored) {
            // customerId is stored as String — if it isn't numeric, skip publish
            return;
        }

        String eventType = decision == DecisionType.AUTO_APPROVE ? "LOAN_APPROVED" : "LOAN_REJECTED";

        notificationEventProducer.publish(NotificationEvent.builder()
                .eventType(eventType)
                .customerId(customerIdLong)
                .data(Map.of(
                        "loanId", loan.getLoanId(),
                        "loanAmount", loan.getLoanAmount()))
                .timestamp(LocalDateTime.now())
                .build());
    }
}

