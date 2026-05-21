package org.cts.bankcore360.account.client;

import org.cts.bankcore360.account.client.dto.BranchDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign HTTP client for communicating with the Branch Service.
 * Automatically handles JWT token forwarding via custom interceptor.
 * Fallback implementation provides stub data when service is unavailable.
 */
// "branch-service" is conceptual — /branches/** lives on auth-service per the API gateway routes,
// so the Eureka name we resolve to is auth-service.
@FeignClient(
    name = "auth-service",
    contextId = "branch-service-client",
    fallbackFactory = BranchServiceFeignClientFallbackFactory.class
)
public interface BranchServiceFeignClient {

    /**
     * Fetch a branch by its ID (internal service-to-service endpoint).
     */
    @GetMapping("/branches/internal/{branchId}")
    ApiResponse<BranchDto> getBranchById(@PathVariable("branchId") Long branchId);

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

