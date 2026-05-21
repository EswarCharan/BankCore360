package org.cts.bankcore360.account.client;

import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.BranchDto;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;

/**
 * Fallback factory for BranchServiceFeignClient.
 * Provides stub data when the Branch Service is unavailable.
 */
@Slf4j
@Component
public class BranchServiceFeignClientFallbackFactory implements FallbackFactory<BranchServiceFeignClient> {

    @Override
    public BranchServiceFeignClient create(Throwable cause) {
        log.error("[FALLBACK] Branch Service unavailable. Cause: {}", cause.getMessage());
        return new BranchServiceFeignClientFallback(cause);
    }

    @Slf4j
    private static class BranchServiceFeignClientFallback implements BranchServiceFeignClient {

        private final Throwable cause;

        public BranchServiceFeignClientFallback(Throwable cause) {
            this.cause = cause;
        }

        @Override
        public ApiResponse<BranchDto> getBranchById(Long branchId) {
            log.warn("[FALLBACK] Returning stub BranchDto for branchId={}", branchId);
            BranchDto stub = buildStubBranch(branchId);
            return new ApiResponse<>(stub, "Using fallback data due to service unavailability", 503);
        }

        private BranchDto buildStubBranch(Long branchId) {
            BranchDto stub = new BranchDto();
            stub.setId(branchId);
            stub.setBranchCode("BR-" + branchId);
            stub.setBranchName("Branch-" + branchId + " (fallback)");
            stub.setIsActive(true);
            return stub;
        }
    }
}

