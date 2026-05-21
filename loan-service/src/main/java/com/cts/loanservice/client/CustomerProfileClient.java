package com.cts.loanservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "customer-service", contextId = "customer-profile-client", path = "/api/v1")
public interface CustomerProfileClient {

    @GetMapping("/customers/{customerId}")
    ApiResponse<CustomerProfileResponse> getCustomerProfile(@PathVariable("customerId") String customerId);

    /** Translates userId (from JWT) into the customer profile. */
    @GetMapping("/customers/by-user/{userId}")
    ApiResponse<CustomerProfileResponse> getCustomerByUserId(@PathVariable("userId") String userId);

    class CustomerProfileResponse {
        public Long customerId;
        public String fullName;
        public String email;
        public String kycStatus;
        public String phoneNumber;
        public Long branchId;

        // Legacy fields kept for compatibility with LoanApplicationService checks
        public String employmentType;
        public String customerRiskFlags;
    }

    class ApiResponse<T> {
        public boolean success;
        public String message;
        public T data;
    }
}
