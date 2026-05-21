package org.cts.bankcore360.account.client;

import org.cts.bankcore360.account.client.dto.CustomerDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign HTTP client for communicating with the Customer Service.
 * Automatically handles JWT token forwarding via custom interceptor.
 * Fallback implementation provides stub data when service is unavailable.
 */
@FeignClient(
    name = "customer-service",
    path = "/api/v1",
    fallbackFactory = CustomerServiceFeignClientFallbackFactory.class
)
public interface CustomerServiceFeignClient {

    /**
     * Fetch a customer by their ID.
     */
    @GetMapping("/customers/{customerId}")
    ApiResponse<CustomerDto> getCustomerById(@PathVariable("customerId") Long customerId);

    /**
     * Fetch a customer by their linked User ID.
     */
    @GetMapping("/customers/by-user/{userId}")
    ApiResponse<CustomerDto> getCustomerByUserId(@PathVariable("userId") Long userId);

    /**
     * Returns IDs of all soft-deleted customers. Used to filter account lists.
     */
    @GetMapping("/customers/deleted-ids")
    java.util.List<Long> getDeletedCustomerIds();

    /**
     * Generic API response wrapper expected from the service.
     */
    @lombok.Data
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    class ApiResponse<T> {
        private T data;
        private String message;
        private int status;
    }
}

