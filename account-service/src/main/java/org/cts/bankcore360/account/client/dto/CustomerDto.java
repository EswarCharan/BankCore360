package org.cts.bankcore360.account.client.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CustomerDto {
    private Long customerId;
    private Long userId;
    private String fullName;
    private String kycStatus;   // PENDING, APPROVED, REJECTED, UNDER_REVIEW

    public boolean isKycApproved() {
        return "APPROVED".equalsIgnoreCase(kycStatus);
    }
}
