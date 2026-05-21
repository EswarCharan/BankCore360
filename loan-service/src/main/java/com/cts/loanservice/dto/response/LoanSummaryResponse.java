package com.cts.loanservice.dto.response;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.domain.enums.LoanType;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class LoanSummaryResponse {

    private Long loanId;
    private String customerId;
    private LoanType loanType;
    private LoanState loanState;
    private BigDecimal loanAmount;
    private Integer loanTenureMonths;
    private BigDecimal emiAmount;

    public static LoanSummaryResponse from(LoanApplication loan) {
        LoanSummaryResponse r = new LoanSummaryResponse();
        r.loanId = loan.getLoanId();
        r.customerId = loan.getCustomerId();
        r.loanType = loan.getLoanType();
        r.loanAmount = loan.getLoanAmount();
        r.loanTenureMonths = loan.getLoanTenureMonths();
        r.emiAmount = loan.getEmiAmount();
        r.loanState = loan.getLoanState();
        return r;
    }

    /* Getters */
}
