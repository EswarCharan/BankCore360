package org.cts.transactionservice.clients;

import org.cts.transactionservice.dto.response.BranchDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for communicating with Branch Service.
 * Branches are owned by auth-service at /branches/** (no /api/v1 context-path).
 */
// Branches are owned by auth-service; "branch-service" was a label, not a Eureka registration.
@FeignClient(
        name = "auth-service",
        contextId = "branch-service-client"
)
public interface BranchServiceClient {
    @GetMapping("/branches/internal/{branchId}/exists")
    boolean branchExists(@PathVariable("branchId") Long branchId);
}