package org.cts.bankcore360.account.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BalanceUpdateResponse {

    private Long accountId;
    private BigDecimal previousBalance;
    private BigDecimal newBalance;
    private BigDecimal transactionAmount;
    private String type;
    private String message;
    private boolean success;
}
