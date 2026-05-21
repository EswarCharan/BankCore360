package com.cts.loanservice.dto.response;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.domain.enums.LoanType;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class LoanResponse {

    private Long loanId;
    private LoanType loanType;
    private LoanState loanState;
    private DecisionType decision;
    private Integer riskScore;

    private BigDecimal loanAmount;
    private Integer loanTenureMonths;
    private BigDecimal interestRate;
    private BigDecimal emiAmount;

    private LocalDateTime applicationDate;
    private LocalDateTime decisionDate;

    public static LoanResponse from(LoanApplication loan) {
        LoanResponse r = new LoanResponse();
        r.loanId = loan.getLoanId();
        r.loanType = loan.getLoanType();
        r.loanState = loan.getLoanState();
        r.decision = loan.getDecision();
        r.riskScore = loan.getRiskScore();
        r.loanAmount = loan.getLoanAmount();
        r.loanTenureMonths = loan.getLoanTenureMonths();
        r.interestRate = loan.getInterestRate();
        r.emiAmount = loan.getEmiAmount();
        r.applicationDate = loan.getApplicationDate();
        r.decisionDate = loan.getDecisionDate();
        return r;
    }

    /* Getters */
}