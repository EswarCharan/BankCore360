package com.cts.loanservice.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
@Getter
@Setter
public class RuleConfigRequest {

    @NotBlank
    private String ruleName;

    private String description;

    @NotNull
    private Boolean enabled;

    private String thresholdValue;

    /* Getters & Setters */
}