package org.cts.bankcore360.account.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Response for a real bank Account (POST /accounts, GET /accounts/{id}, etc.)
 * Only contains fields that belong to the Account entity.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountResponse {
    private Long id;
    private String accountNumber;
    private String accountType;
    private Double balance;
    private String status;
    private Long customerId;
    private Long userId;
    private String customerName;
    private Long branchId;
    private String branchName;
    private LocalDateTime openedDate;
    private String openedBy;
    private BigDecimal monthlyIncome;
}
