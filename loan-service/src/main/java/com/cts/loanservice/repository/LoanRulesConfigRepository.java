package com.cts.loanservice.repository;

import com.cts.loanservice.domain.LoanRulesConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface LoanRulesConfigRepository
        extends JpaRepository<LoanRulesConfig, Long> {

    LoanRulesConfig findByRuleName(String ruleName);
}
