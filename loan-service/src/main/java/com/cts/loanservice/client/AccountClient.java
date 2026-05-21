package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@FeignClient(name = "account-service", contextId = "account-client", path = "/api/v1")
public interface AccountClient {

    @GetMapping("/accounts/{accountId}")
    ApiResponse<AccountSummaryResponse> getAccountSummary(@PathVariable("accountId") String accountId);

    class AccountSummaryResponse {
        public Long id;
        public String accountNumber;
        public String accountType;
        public String status;
        public Double balance;
        public Long customerId;
        public Long userId;
        public Long branchId;
        public LocalDateTime openedDate;
        public String openedBy;

        // Fields used by loan eligibility checks (not returned by account-service, default to safe values)
        public BigDecimal avgMonthlyBalance;
        public BigDecimal existingLoanEmiTotal;
        public Integer lowBalanceDays;

        public String getAccountStatus() {
            return status;
        }

        public String getAccountOpenDate() {
            return openedDate != null ? openedDate.toLocalDate().toString() : null;
        }
    }

    class ApiResponse<T> {
        public boolean success;
        public String message;
        public T data;
    }
}
