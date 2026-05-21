package com.cts.loanservice.repository;

import com.cts.loanservice.domain.LoanRuleEvaluation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LoanRuleEvaluationRepository
        extends JpaRepository<LoanRuleEvaluation, Long> {

    List<LoanRuleEvaluation> findByLoanIdOrderByEvaluatedAtAsc(Long loanId);
}