package com.cts.loanservice.service;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.LoanRuleEvaluation;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.repository.LoanRuleEvaluationRepository;
import com.cts.loanservice.rules.RuleEngineService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/**
 * Re-evaluates risk for loans tied to an account when an external signal
 * (typically a bounce from transaction-service) indicates the underlying
 * metrics may have changed.
 *
 * Never overrides a final officer decision. Records a fresh evaluation row
 * for audit so the original decision is preserved.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class LoanRiskRecomputeService {

    private static final Set<LoanState> RECOMPUTABLE = EnumSet.of(
            LoanState.SUBMITTED,
            LoanState.NEEDS_REVIEW,
            LoanState.AUTO_APPROVED
    );

    private final LoanApplicationRepository loanRepository;
    private final LoanRuleEvaluationRepository ruleEvalRepository;
    private final LoanApplicationAggregator aggregator;
    private final RuleEngineService ruleEngineService;
    private final AuditService auditService;

    @Transactional
    public int recomputeForAccount(String accountId, String reason) {
        List<LoanApplication> candidates = loanRepository.findByRepaymentAccountId(accountId);
        int recomputed = 0;

        for (LoanApplication loan : candidates) {
            if (!RECOMPUTABLE.contains(loan.getLoanState())) {
                continue;
            }
            aggregator.refreshSnapshots(loan);
            RuleEngineService.RuleResult result = ruleEngineService.evaluate(loan);

            LoanRuleEvaluation eval = new LoanRuleEvaluation();
            eval.setLoanId(loan.getLoanId());
            eval.setRuleName("RISK_RECOMPUTE");
            eval.setRuleResult(result.decision().name());
            eval.setScoreContribution(result.riskScore());
            eval.setRuleInput("reason=" + reason);
            eval.setEvaluatedAt(LocalDateTime.now());
            ruleEvalRepository.save(eval);

            // Only escalate APPROVED loans to NEEDS_REVIEW; do not silently flip
            // OFFICER_APPROVED/REJECTED loans — those are final.
            if (loan.getLoanState() == LoanState.AUTO_APPROVED
                    && result.decision() != com.cts.loanservice.domain.enums.DecisionType.AUTO_APPROVE) {
                LoanState previous = loan.getLoanState();
                loan.setLoanState(LoanState.NEEDS_REVIEW);
                loanRepository.save(loan);
                auditService.audit(
                        loan.getLoanId(),
                        "RISK_RECOMPUTE",
                        previous,
                        loan.getLoanState(),
                        "Recomputed due to: " + reason
                );
            } else {
                auditService.audit(
                        loan.getLoanId(),
                        "RISK_RECOMPUTE",
                        loan.getLoanState(),
                        loan.getLoanState(),
                        "Recomputed (no state change) due to: " + reason
                );
            }
            recomputed++;
        }
        log.info("Recompute complete — accountId={}, loansEvaluated={}", accountId, recomputed);
        return recomputed;
    }
}
