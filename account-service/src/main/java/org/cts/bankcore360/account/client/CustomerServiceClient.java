package org.cts.bankcore360.account.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.CustomerDto;
import org.cts.bankcore360.account.exception.ServiceCommunicationException;
import org.springframework.stereotype.Component;

/**
 * HTTP client for communicating with the Customer Service (monolith at /api/v1/customers).
 * Now uses Feign client for inter-service communication.
 *
 * Demonstrates microservice inter-service communication:
 *   Account Service  ──HTTP GET──►  Customer Service  (verify KYC, get customer name)
 *
 * Falls back to stub data when the Customer Service is unavailable,
 * allowing the Account Service to be tested independently.
 * JWT tokens are automatically forwarded via Feign interceptor.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class CustomerServiceClient {

    private final CustomerServiceFeignClient customerServiceFeignClient;

    /**
     * Fetches a customer by ID from the Customer Service using Feign client.
     * Falls back to stub data if the remote service is unreachable or returns errors.
     */
    public CustomerDto getCustomerById(Long customerId) {
        log.info("[INTER-SERVICE] Fetching customer {} from Customer Service", customerId);
        try {
            CustomerServiceFeignClient.ApiResponse<CustomerDto> response =
                customerServiceFeignClient.getCustomerById(customerId);
            if (response != null && response.getData() != null) {
                log.info("[INTER-SERVICE] Customer {} retrieved successfully", customerId);
                return response.getData();
            }
        } catch (ServiceCommunicationException e) {
            log.warn("[INTER-SERVICE] Customer Service error for customerId={}. Using stub. Error: {}",
                    customerId, e.getMessage());
        } catch (Exception e) {
            log.warn("[INTER-SERVICE] Customer Service unavailable for customerId={}. Using stub. Error: {}",
                    customerId, e.getMessage());
        }
        return buildStubCustomer(customerId);
    }

    /**
     * Fetches a customer by their linked userId from the Customer Service using Feign client.
     * Used to resolve the customer profile from a logged-in user's JWT.
     * Falls back to stub data if the remote service is unreachable or returns errors.
     */
    public CustomerDto getCustomerByUserId(Long userId) {
        log.info("[INTER-SERVICE] Fetching customer by userId {} from Customer Service", userId);
        try {
            CustomerServiceFeignClient.ApiResponse<CustomerDto> response =
                customerServiceFeignClient.getCustomerByUserId(userId);
            if (response != null && response.getData() != null) {
                log.info("[INTER-SERVICE] Customer for userId={} retrieved successfully", userId);
                return response.getData();
            }
        } catch (ServiceCommunicationException e) {
            log.warn("[INTER-SERVICE] Customer Service error for userId={}. Using stub. Error: {}",
                    userId, e.getMessage());
        } catch (Exception e) {
            log.warn("[INTER-SERVICE] Customer Service unavailable for userId={}. Using stub. Error: {}",
                    userId, e.getMessage());
        }
        return buildStubCustomerForUser(userId);
    }

    private CustomerDto buildStubCustomer(Long customerId) {
        log.debug("[FALLBACK] Returning stub CustomerDto for customerId={}", customerId);
        CustomerDto stub = new CustomerDto();
        stub.setCustomerId(customerId);
        stub.setUserId(customerId);
        stub.setFullName("Customer-" + customerId + " (fallback)");
        stub.setKycStatus("APPROVED");
        return stub;
    }

    private CustomerDto buildStubCustomerForUser(Long userId) {
        // Do NOT fabricate a CustomerDto here — we don't actually know the real customerId
        // from a userId without calling customer-service, and silently substituting userId
        // for customerId causes downstream rows to be written with the wrong FK.
        throw new ServiceCommunicationException(
                "Couldnt communicate with account",
                        "customer-service must be reachable for this operation.");
    }

    /**
     * Returns IDs of all soft-deleted customers. Used by getAllAccounts() to filter them out.
     * Returns empty list if customer-service is unavailable (safe fallback — shows all accounts).
     */
    public java.util.List<Long> getDeletedCustomerIds() {
        log.info("[INTER-SERVICE] Fetching deleted customer IDs from Customer Service");
        try {
            java.util.List<Long> ids = customerServiceFeignClient.getDeletedCustomerIds();
            return ids != null ? ids : java.util.Collections.emptyList();
        } catch (Exception e) {
            log.warn("[INTER-SERVICE] Could not fetch deleted customer IDs. Error: {}", e.getMessage());
            return java.util.Collections.emptyList();
        }
    }
}
