package org.cts.bankcore360.account.client;

import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.CustomerDto;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Fallback factory for CustomerServiceFeignClient.
 * Provides stub data when the Customer Service is unavailable.
 */
@Slf4j
@Component
public class CustomerServiceFeignClientFallbackFactory implements FallbackFactory<CustomerServiceFeignClient> {

    @Override
    public CustomerServiceFeignClient create(Throwable cause) {
        log.error("[FALLBACK] Customer Service unavailable. Cause: {}", cause.getMessage());
        return new CustomerServiceFeignClientFallback(cause);
    }

    @Slf4j
    private static class CustomerServiceFeignClientFallback implements CustomerServiceFeignClient {

        private final Throwable cause;

        public CustomerServiceFeignClientFallback(Throwable cause) {
            this.cause = cause;
        }

        @Override
        public ApiResponse<CustomerDto> getCustomerById(Long customerId) {
            log.warn("[FALLBACK] Returning stub CustomerDto for customerId={}", customerId);
            CustomerDto stub = buildStubCustomer(customerId);
            return new ApiResponse<>(stub, "Using fallback data due to service unavailability", 503);
        }

        @Override
        public ApiResponse<CustomerDto> getCustomerByUserId(Long userId) {
            log.warn("[FALLBACK] Returning stub CustomerDto for userId={}", userId);
            CustomerDto stub = buildStubCustomerForUser(userId);
            return new ApiResponse<>(stub, "Using fallback data due to service unavailability", 503);
        }

        @Override
        public java.util.List<Long> getDeletedCustomerIds() {
            log.warn("[FALLBACK] Could not fetch deleted customer IDs, returning empty list");
            return java.util.Collections.emptyList();
        }

        private CustomerDto buildStubCustomer(Long customerId) {
            CustomerDto stub = new CustomerDto();
            stub.setCustomerId(customerId);
            stub.setUserId(customerId);
            stub.setFullName("Customer-" + customerId + " (fallback)");
            stub.setKycStatus("APPROVED");
            return stub;
        }

        private CustomerDto buildStubCustomerForUser(Long userId) {
            CustomerDto stub = new CustomerDto();
            stub.setCustomerId(userId);
            stub.setUserId(userId);
            stub.setFullName("Customer-" + userId + " (fallback)");
            stub.setKycStatus("APPROVED");
            return stub;
        }
    }
}

