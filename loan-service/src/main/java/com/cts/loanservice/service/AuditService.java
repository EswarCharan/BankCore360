package com.cts.loanservice.service;

import com.cts.loanservice.domain.LoanAuditLog;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.repository.LoanAuditLogRepository;
import com.cts.loanservice.security.RequestContext;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuditService {

    private final LoanAuditLogRepository auditRepository;
    private final RequestContext requestContext;

    public AuditService(
            LoanAuditLogRepository auditRepository,
            RequestContext requestContext
    ) {
        this.auditRepository = auditRepository;
        this.requestContext = requestContext;
    }

    public void audit(
            Long loanId,
            String action,
            LoanState oldState,
            LoanState newState,
            String remarks
    ) {

        LoanAuditLog log = new LoanAuditLog();
        log.setLoanId(loanId);
        log.setAction(action);
        log.setOldState(oldState);
        log.setNewState(newState);
        log.setPerformedBy(requestContext.getUserId());
        log.setPerformedRole(String.join(",", requestContext.getRoles()));
        log.setRemarks(remarks);
        log.setTimestamp(LocalDateTime.now());

        auditRepository.save(log);
    }
}