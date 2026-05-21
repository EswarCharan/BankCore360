package com.cts.loanservice.controller;

import com.cts.loanservice.client.CustomerProfileClient;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.dto.request.ApplyLoanRequest;
import com.cts.loanservice.dto.response.AuditLogResponse;
import com.cts.loanservice.dto.response.LoanResponse;
import com.cts.loanservice.dto.response.LoanSummaryResponse;
import com.cts.loanservice.exception.LoanNotFoundException;
import com.cts.loanservice.exception.UnauthorizedActionException;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.repository.LoanAuditLogRepository;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.service.LoanApplicationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Tag(name = "Customer Loans", description = "Customer loan application and viewing APIs")
@RestController
@RequestMapping(
        value = "/loans",
        produces = MediaType.APPLICATION_JSON_VALUE
)
public class LoanController {

    private final LoanApplicationService loanService;
    private final LoanApplicationRepository loanRepository;
    private final LoanAuditLogRepository auditRepository;
    private final RequestContext requestContext;
    private final CustomerProfileClient customerClient;

    public LoanController(
            LoanApplicationService loanService,
            LoanApplicationRepository loanRepository,
            LoanAuditLogRepository auditRepository,
            RequestContext requestContext,
            CustomerProfileClient customerClient
    ) {
        this.loanService = loanService;
        this.loanRepository = loanRepository;
        this.auditRepository = auditRepository;
        this.requestContext = requestContext;
        this.customerClient = customerClient;
    }

    /** Resolves the JWT userId to the real customerId via customer-service. Falls back to userId. */
    private String resolveCustomerId() {
        String userId = requestContext.getUserId();
        try {
            var resp = customerClient.getCustomerByUserId(userId);
            if (resp != null && resp.data != null && resp.data.customerId != null) {
                return String.valueOf(resp.data.customerId);
            }
        } catch (Exception e) {
            log.warn("Could not resolve customerId for userId={}, falling back: {}", userId, e.getMessage());
        }
        return userId;
    }

    @PostMapping(
            value = "/apply",
            consumes = MediaType.APPLICATION_JSON_VALUE
    )
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Apply for a loan")
    public LoanResponse applyLoan(@Valid @RequestBody ApplyLoanRequest request) {
        return LoanResponse.from(loanService.applyLoan(request));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    @Operation(summary = "Get all loans of the logged-in customer")
    public List<LoanSummaryResponse> myLoans() {
        String customerId = resolveCustomerId();

        return loanRepository.findByCustomerId(customerId)
                .stream()
                .map(LoanSummaryResponse::from)
                .collect(Collectors.toList());
    }

    @GetMapping("/{loanId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'CSR', 'LOAN_MANAGER', 'ADMIN', 'BRANCH_MANAGER', 'COMPLIANCE_OFFICER')")
    @Operation(summary = "Get loan details by loan ID")
    public LoanResponse getLoan(@PathVariable Long loanId) {

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new LoanNotFoundException("Loan not found"));

        if (requestContext.hasRole("CUSTOMER") && !loan.getCustomerId().equals(resolveCustomerId())) {
            throw new UnauthorizedActionException("You cannot access this loan");
        }

        return LoanResponse.from(loan);
    }

    /**
     * Customer-accessible audit trail for a loan.
     *
     * The /admin/loans/{id}/audit endpoint is staff-only; this mirror lets a CUSTOMER
     * view the timeline for their OWN loan (ownership enforced below).
     */
    @GetMapping("/{loanId}/audit")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'CSR', 'LOAN_MANAGER', 'ADMIN', 'BRANCH_MANAGER', 'COMPLIANCE_OFFICER')")
    @Operation(summary = "Get audit trail for a loan (customer can view their own)")
    public List<AuditLogResponse> getLoanAudit(@PathVariable Long loanId) {

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new LoanNotFoundException("Loan not found"));

        if (requestContext.hasRole("CUSTOMER") && !loan.getCustomerId().equals(resolveCustomerId())) {
            throw new UnauthorizedActionException("You cannot access this loan");
        }

        return auditRepository.findByLoanIdOrderByTimestampDesc(loanId).stream()
                .map(AuditLogResponse::from)
                .collect(Collectors.toList());
    }
}