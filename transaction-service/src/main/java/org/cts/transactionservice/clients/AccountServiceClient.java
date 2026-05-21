package org.cts.transactionservice.clients;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.cts.transactionservice.dto.request.BalanceUpdateRequest;
import org.cts.transactionservice.dto.response.AccountResponse;
import org.cts.transactionservice.dto.response.BalanceUpdateResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

// feign client communicating with account service via Eureka discovery
// account-service runs on port 8083 with context-path /api/v1
// account-service wraps every response body in ApiResponse<T>, so we unwrap here.
@FeignClient(name = "account-service")
public interface AccountServiceClient {

    // Use the internal endpoint that skips customer-ownership check —
    // a customer-initiated TRANSFER must be able to read the destination
    // account even though it's owned by another customer.
    @GetMapping("/api/v1/accounts/internal/{accountId}")
    ApiResponse<AccountResponse> getAccountById(@PathVariable("accountId") Long accountId);

    @GetMapping("/api/v1/accounts/{accountId}/exists")
    ApiResponse<Boolean> accountExists(@PathVariable("accountId") Long accountId);

    @GetMapping("/api/v1/accounts/{accountId}/customer/{customerId}")
    ApiResponse<Boolean> customerOwnsAccount(
            @PathVariable("customerId") Long customerId,
            @PathVariable("accountId") Long accountId
    );

    @PostMapping("/api/v1/accounts/balance/update")
    ApiResponse<BalanceUpdateResponse> updateBalance(@RequestBody BalanceUpdateRequest request);

    /** Mirrors account-service's common.ApiResponse so Feign can deserialize it. */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    class ApiResponse<T> {
        private boolean success;
        private String message;
        private T data;
        private String timestamp;
    }
}
