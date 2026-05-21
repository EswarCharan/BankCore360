package org.cts.transactionservice.clients;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.Map;

/**
 * Fire-and-forget signal to loan-service that an account's risk metrics changed
 * (typically a new BOUNCED debit). Loan-service decides whether to recompute.
 *
 * Internal endpoint — never exposed through the API gateway.
 */
@FeignClient(name = "loan-service", contextId = "loan-service-signal")
public interface LoanServiceSignalClient {

    @PostMapping("/loans/internal/recompute")
    void notifyRiskSignal(@RequestBody Map<String, Object> body);
}
