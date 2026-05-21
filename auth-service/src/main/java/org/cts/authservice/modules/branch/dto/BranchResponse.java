package org.cts.authservice.modules.branch.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BranchResponse {
    private Long id;
    private String code;
    private String name;
    private String city;
    private String state;
    private String postalCode;
    private String phone;
    private String email;
    private Boolean isActive;
}

