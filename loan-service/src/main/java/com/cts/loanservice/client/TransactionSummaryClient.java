package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.math.BigDecimal;
import java.util.List;

@FeignClient(name = "transaction-service", contextId = "transaction-summary-client")
public interface TransactionSummaryClient {

    @GetMapping("/transactions/account/{accountId}")
    List<TransactionSummaryResponse> getTransactionsByAccount(
            @PathVariable("accountId") Long accountId
    );

    class TransactionSummaryResponse {
        public Long id;
        public String referenceNumber;
        public Long fromAccountId;
        public Long toAccountId;
        public BigDecimal amount;
        public String transactionType;
        public String status;
        public String description;
        public String createdAt;

        // Derived fields expected by LoanApplicationService (defaulted to safe values)
        public Integer salaryCreditCount = 0;
        public BigDecimal salaryAverageAmount = BigDecimal.ZERO;
        public BigDecimal salaryVariance = BigDecimal.ZERO;
        public Integer emiDebitCount = 0;
        public Integer emiBounceCount = 0;
        public BigDecimal avgMonthlyCredit = BigDecimal.ZERO;
        public BigDecimal avgMonthlyDebit = BigDecimal.ZERO;
    }
}
