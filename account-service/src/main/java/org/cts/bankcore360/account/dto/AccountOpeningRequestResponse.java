package org.cts.bankcore360.account.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Response for an Account Opening Request (POST /account-requests, fulfil, reject, etc.)
 * Only contains fields that belong to the AccountOpeningRequest entity.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountOpeningRequestResponse {
    private Long id;
    private Long customerId;
    private String customerName;
    private String accountType;
    private Long branchId;
    private String branchName;
    private Double initialDeposit;
    private String requestStatus;           // PENDING, FULFILLED, REJECTED, CANCELLED
    private Long createdAccountId;          // set after fulfilment
    private String createdAccountNumber;    // set after fulfilment
    private String actionedBy;             // CSR email who fulfilled/rejected
    private String rejectionReason;
    private LocalDateTime actionedAt;
    private LocalDateTime createdAt;
    private BigDecimal monthlyIncome;
}
