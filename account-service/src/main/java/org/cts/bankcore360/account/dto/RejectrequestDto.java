package org.cts.bankcore360.account.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class RejectrequestDto {

    @NotBlank(message = "Rejection reason is mandatory")
    private String rejectionReason;
}
