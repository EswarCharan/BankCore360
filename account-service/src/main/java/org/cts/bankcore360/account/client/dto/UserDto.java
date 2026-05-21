package org.cts.bankcore360.account.client.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private String email;
    private String role;        // ADMIN, BRANCH_MANAGER, CSR, LOAN_MANAGER, CUSTOMER, etc.
    private Long branchId;
    private String status;      // ACTIVE, INACTIVE, SUSPENDED
}
