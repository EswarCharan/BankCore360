package org.cts.bankcore360.account.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.UserDto;
import org.cts.bankcore360.account.exception.ServiceCommunicationException;
import org.springframework.stereotype.Component;

/**
 * HTTP client for communicating with the User Service (monolith at /api/v1/users).
 * Now uses Feign client for inter-service communication.
 *
 * Demonstrates microservice inter-service communication:
 *   Account Service  ──HTTP GET──►  User Service  (resolve user role + branch for JWT auth)
 *
 * The Account Service cannot look up users locally — it calls the User Service to
 * load user details (email, role, branchId) needed for security context population.
 * JWT tokens are automatically forwarded via Feign interceptor.
 *
 * Falls back to a configurable stub user when the User Service is unavailable.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class UserServiceClient {

    private final UserServiceFeignClient userServiceFeignClient;

    /**
     * Fetches a user by email from the User Service using Feign client.
     * This is called by CustomUserDetailsService on every authenticated request.
     * Falls back to stub data if the remote service is unreachable or returns errors.
     */
    public UserDto getUserByEmail(String email) {
        log.info("[INTER-SERVICE] Fetching user '{}' from User Service", email);
        try {
            UserServiceFeignClient.ApiResponse<UserDto> response = userServiceFeignClient.getUserByEmail(email);
            if (response != null && response.getData() != null) {
                log.info("[INTER-SERVICE] User '{}' retrieved with role={}", email, response.getData().getRole());
                return response.getData();
            }
        } catch (ServiceCommunicationException e) {
            log.warn("[INTER-SERVICE] User Service error for email='{}'. Using stub. Error: {}",
                    email, e.getMessage());
        } catch (Exception e) {
            log.warn("[INTER-SERVICE] User Service unavailable for email='{}'. Using stub. Error: {}",
                    email, e.getMessage());
        }
        // Fallback is handled by the FallbackFactory
        return buildStubUser(email);
    }

    private UserDto buildStubUser(String email) {
        log.debug("[FALLBACK] Returning stub UserDto for email='{}'", email);
        UserDto stub = new UserDto();
        stub.setId(1L);
        stub.setEmail(email);
        stub.setRole("BRANCH_MANAGER");  // Default fallback role
        stub.setBranchId(1L);
        stub.setStatus("ACTIVE");
        return stub;
    }
}
