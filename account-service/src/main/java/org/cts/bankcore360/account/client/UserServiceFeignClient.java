package org.cts.bankcore360.account.client;

import org.cts.bankcore360.account.client.dto.UserDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign HTTP client for communicating with the User Service.
 * Automatically handles JWT token forwarding via custom interceptor.
 * Fallback implementation provides stub data when service is unavailable.
 */
// "user-service" is conceptual — /users/** lives on auth-service per the API gateway routes,
// so the Eureka name we resolve to is auth-service. contextId keeps this distinct from any
// other @FeignClient pointing at auth-service in the same module.
@FeignClient(
    name = "auth-service",
    contextId = "user-service-client",
    fallbackFactory = UserServiceFeignClientFallbackFactory.class
)
public interface UserServiceFeignClient {

    /**
     * Fetch a user by their email address.
     */
    @GetMapping("/users/by-email/{email}")
    ApiResponse<UserDto> getUserByEmail(@PathVariable("email") String email);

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

