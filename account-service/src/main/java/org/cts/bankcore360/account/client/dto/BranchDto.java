package org.cts.bankcore360.account.client.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BranchDto {
    private Long id;
    @JsonProperty("code")
    private String branchCode;
    @JsonProperty("name")
    private String branchName;
    private Boolean isActive;
}
