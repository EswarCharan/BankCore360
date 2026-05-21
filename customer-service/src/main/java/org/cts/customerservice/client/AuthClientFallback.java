package org.cts.customerservice.client;

import org.cts.customerservice.dto.UserResponse;
import org.cts.customerservice.utils.ApiResponse;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Fallback for AuthClient. Spring Cloud OpenFeign + Resilience4j only wires this
 * in when (a) the class is a Spring bean (@Component) AND (b)
 * feign.circuitbreaker.enabled=true is set. Without both, the fallback line in
 * @FeignClient is silently ignored.
 */
@Component
public class AuthClientFallback implements AuthClient {

    @Override
    public ApiResponse<UserResponse> createCustomerUser(Map<String, String> payload) {
        throw new RuntimeException(
                "Auth service is unavailable. Please try again later."
        );
    }
}
