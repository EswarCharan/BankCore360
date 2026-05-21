package org.cts.bankcore360.account.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.BranchDto;
import org.cts.bankcore360.account.exception.ServiceCommunicationException;
import org.springframework.stereotype.Component;

/**
 * HTTP client for communicating with the Branch Service (monolith at /api/v1/branches).
 * Now uses Feign client for inter-service communication.
 *
 * Demonstrates microservice inter-service communication:
 *   Account Service  ──HTTP GET──►  Branch Service  (verify branch is active, get branch name)
 *
 * Falls back to stub data when the Branch Service is unavailable.
 * JWT tokens are automatically forwarded via Feign interceptor.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BranchServiceClient {

    private final BranchServiceFeignClient branchServiceFeignClient;

    /**
     * Fetches a branch by ID from the Branch Service using Feign client.
     * Falls back to stub data if the remote service is unreachable or returns errors.
     */
    public BranchDto getBranchById(Long branchId) {
        log.info("[INTER-SERVICE] Fetching branch {} from Branch Service", branchId);
        try {
            BranchServiceFeignClient.ApiResponse<BranchDto> response = branchServiceFeignClient.getBranchById(branchId);
            if (response != null && response.getData() != null) {
                log.info("[INTER-SERVICE] Branch {} retrieved successfully", branchId);
                return response.getData();
            }
        } catch (ServiceCommunicationException e) {
            log.warn("[INTER-SERVICE] Branch Service error for branchId={}. Using stub. Error: {}",
                    branchId, e.getMessage());
        } catch (Exception e) {
            log.warn("[INTER-SERVICE] Branch Service unavailable for branchId={}. Using stub. Error: {}",
                    branchId, e.getMessage());
        }
        return buildStubBranch(branchId);
    }

    private BranchDto buildStubBranch(Long branchId) {
        log.debug("[FALLBACK] Returning stub BranchDto for branchId={}", branchId);
        BranchDto stub = new BranchDto();
        stub.setId(branchId);
        stub.setBranchCode("BR-" + branchId);
        stub.setBranchName("Branch-" + branchId + " (fallback)");
        stub.setIsActive(true);
        return stub;
    }
}
