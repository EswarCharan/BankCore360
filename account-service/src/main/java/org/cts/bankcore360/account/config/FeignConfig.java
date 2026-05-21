package org.cts.bankcore360.account.config;

import feign.RequestInterceptor;
import feign.Response;
import feign.codec.ErrorDecoder;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.exception.ServiceCommunicationException;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Configures OpenFeign clients with:
 * 1. JWT token forwarding interceptor (from incoming request's security context or headers)
 * 2. Custom error decoder for handling service errors
 */
@Slf4j
@Configuration
public class FeignConfig {

    /**
     * RequestInterceptor bean that forwards the JWT token from the incoming request
     * to all outgoing Feign service calls.
     */
    @Bean
    public RequestInterceptor requestInterceptor() {
        return template -> {
            try {
                // Try to get token from Spring Security context first
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.getCredentials() instanceof String token) {
                    template.header("Authorization", "Bearer " + token);
                    log.debug("[FEIGN] JWT token forwarded from security context");
                    return;
                }

                // Fallback: Extract token from the current request's Authorization header
                ServletRequestAttributes attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
                if (attrs != null) {
                    String authHeader = attrs.getRequest().getHeader("Authorization");
                    if (authHeader != null && authHeader.startsWith("Bearer ")) {
                        template.header("Authorization", authHeader);
                        log.debug("[FEIGN] JWT token forwarded from request header");
                        return;
                    }
                }

                log.debug("[FEIGN] No JWT token available to forward");
            } catch (Exception e) {
                log.debug("[FEIGN] Could not extract JWT token: {}", e.getMessage());
            }
        };
    }

    /**
     * Custom error decoder for Feign responses.
     * Converts HTTP error responses into ServiceCommunicationException.
     */
    @Bean
    public ErrorDecoder errorDecoder() {
        return (methodKey, response) -> {
            String serviceName = extractServiceName(methodKey);
            String errorMessage = extractErrorMessage(response);

            log.error("[FEIGN] Service {} returned error. Status: {}. Message: {}",
                    serviceName, response.status(), errorMessage);

            return new ServiceCommunicationException(
                    serviceName,
                    response.status(),
                    String.format("Service '%s' error (HTTP %d): %s", serviceName, response.status(), errorMessage)
            );
        };
    }

    /**
     * Extract service name from Feign method key.
     * Example: "CustomerServiceFeignClient#getCustomerById(Long)" -> "CustomerService"
     */
    private String extractServiceName(String methodKey) {
        if (methodKey == null || methodKey.isEmpty()) {
            return "UnknownService";
        }
        String[] parts = methodKey.split("#");
        if (parts.length > 0) {
            String className = parts[0];
            // Remove "FeignClient" suffix if present
            if (className.endsWith("FeignClient")) {
                className = className.replace("FeignClient", "");
            }
            return className;
        }
        return "UnknownService";
    }

    /**
     * Extract error message from Feign response body.
     */
    private String extractErrorMessage(Response response) {
        try {
            if (response.body() != null) {
                java.io.BufferedReader reader = new java.io.BufferedReader(
                    response.body().asReader(java.nio.charset.StandardCharsets.UTF_8));
                String body = reader.readLine();
                if (body != null && !body.isEmpty()) {
                    // Try to extract message field if it's JSON
                    if (body.contains("\"message\"")) {
                        return body;
                    }
                    return body.length() > 200 ? body.substring(0, 200) : body;
                }
            }
        } catch (Exception e) {
            log.debug("Could not extract error message from response: {}", e.getMessage());
        }
        return "No response body";
    }
}


