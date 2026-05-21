package org.cts.bankcore360.account.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class AccountRequest {

    // Not required for CUSTOMER-submitted requests — service derives it from JWT
    private Long customerId;

    @NotBlank(message = "Account type is required (SAVINGS, CURRENT or SALARY)")
    private String accountType;

    @NotNull(message = "BranchId is required")
    private Long branchId;

    @Min(value = 0, message = "Initial deposit cannot be negative")
    private Double initialDeposit = 0.0;

    private BigDecimal monthlyIncome;
}
