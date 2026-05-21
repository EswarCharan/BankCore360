package com.cts.loanservice.dto.response;

import com.cts.loanservice.domain.LoanAuditLog;
import com.cts.loanservice.domain.enums.LoanState;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class AuditLogResponse {

    private String action;
    private LoanState oldState;
    private LoanState newState;
    private String performedBy;
    private String performedRole;
    private String remarks;
    private LocalDateTime timestamp;

    public static AuditLogResponse from(LoanAuditLog log) {
        AuditLogResponse r = new AuditLogResponse();
        r.action = log.getAction();
        r.oldState = log.getOldState();
        r.newState = log.getNewState();
        r.performedBy = log.getPerformedBy();
        r.performedRole = log.getPerformedRole();
        r.remarks = log.getRemarks();
        r.timestamp = log.getTimestamp();
        return r;
    }

    /* Getters */
}