package com.cts.loanservice.dto.request;

import com.cts.loanservice.domain.enums.DecisionType;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;
@Getter
@Setter
public class OfficerDecisionRequest {

    @NotNull
    private DecisionType decision;

    private String remarks;

    /* Getters & Setters */
}