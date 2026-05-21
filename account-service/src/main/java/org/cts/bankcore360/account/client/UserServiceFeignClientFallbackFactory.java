package org.cts.bankcore360.account.client;

import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.UserDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Fallback factory for UserServiceFeignClient.
 * Provides stub data when the User Service is unavailable.
 */
@Slf4j
@Component
public class UserServiceFeignClientFallbackFactory implements FallbackFactory<UserServiceFeignClient> {

    @Value("${services.user.fallback-role:BRANCH_MANAGER}")
    private String fallbackRole;

    @Override
    public UserServiceFeignClient create(Throwable cause) {
        log.error("[FALLBACK] User Service unavailable. Cause: {}", cause.getMessage());
        return new UserServiceFeignClientFallback(cause, fallbackRole);
    }

    @Slf4j
    private static class UserServiceFeignClientFallback implements UserServiceFeignClient {

        private final Throwable cause;
        private final String fallbackRole;

        public UserServiceFeignClientFallback(Throwable cause, String fallbackRole) {
            this.cause = cause;
            this.fallbackRole = fallbackRole;
        }

        @Override
        public ApiResponse<UserDto> getUserByEmail(String email) {
            log.warn("[FALLBACK] Returning stub UserDto for email='{}' with role={}", email, fallbackRole);
            UserDto stub = buildStubUser(email);
            return new ApiResponse<>(stub, "Using fallback data due to service unavailability", 503);
        }

        private UserDto buildStubUser(String email) {
            UserDto stub = new UserDto();
            stub.setId(1L);
            stub.setEmail(email);
            stub.setRole(fallbackRole);
            stub.setBranchId(1L);
            stub.setStatus("ACTIVE");
            return stub;
        }
    }
}

