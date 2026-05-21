package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Reads the loan-profile projection of an Account from account-service.
 * Internal endpoint — never reachable via the API gateway.
 */
@FeignClient(name = "account-service", contextId = "account-loan-profile-client", path = "/api/v1")
public interface AccountLoanProfileClient {

    @GetMapping("/accounts/internal/{accountId}/loan-profile")
    ApiResponse<AccountLoanProfileDto> getLoanProfile(@PathVariable("accountId") Long accountId);

    class AccountLoanProfileDto {
        public Long accountId;
        public Long customerId;
        public String accountType;                        // SAVINGS | CURRENT | SALARY
        public Integer accountAgeMonths;
        public BigDecimal avgMonthlyBalance;
        public Boolean overdraftEnabled;
        public BigDecimal monthlySalaryCredit;            // null when non-SALARY
        public Integer salaryCreditConsistencyMonths;     // null when non-SALARY
        public Integer lowBalanceDays;
        public Instant snapshotAsOf;
    }

    class ApiResponse<T> {
        public boolean success;
        public String message;
        public T data;
    }
}
