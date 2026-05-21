package com.cts.loanservice.controller;

import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.dto.response.AuditLogResponse;
import com.cts.loanservice.dto.response.CollateralResponse;
import com.cts.loanservice.dto.response.LoanSummaryResponse;
import com.cts.loanservice.exception.LoanNotFoundException;
import com.cts.loanservice.repository.CollateralRepository;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.repository.LoanAuditLogRepository;
import com.cts.loanservice.security.RequestContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/admin")
@Tag(name = "Admin & Compliance")
public class AdminController {

    private final LoanApplicationRepository loanRepository;
    private final LoanAuditLogRepository auditRepository;
    private final CollateralRepository collateralRepository;
    private final RequestContext requestContext;

    public AdminController(
            LoanApplicationRepository loanRepository,
            LoanAuditLogRepository auditRepository,
            CollateralRepository collateralRepository,
            RequestContext requestContext
    ) {
        this.loanRepository = loanRepository;
        this.auditRepository = auditRepository;
        this.collateralRepository = collateralRepository;
        this.requestContext = requestContext;
    }

    @GetMapping("/loans")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPLIANCE_OFFICER', 'BRANCH_MANAGER', 'LOAN_MANAGER', 'CSR')")
    @Operation(summary = "View all loans with optional status filter")
    public List<LoanSummaryResponse> allLoans(@RequestParam(required = false) String status) {
        List<com.cts.loanservice.domain.LoanApplication> loans;
        if (status != null && !status.isBlank()) {
            try {
                LoanState state = LoanState.valueOf(status.toUpperCase());
                loans = loanRepository.findByLoanState(state);
            } catch (IllegalArgumentException e) {
                loans = loanRepository.findAll();
            }
        } else {
            loans = loanRepository.findAll();
        }
        // Branch-scope: staff with a branch in their JWT see only their branch's loans.
        // ADMIN / COMPLIANCE_OFFICER usually have no branchId → see all.
        String branchId = requestContext.getBranchId();
        return loans.stream()
                .filter(l -> branchId == null || Objects.equals(branchId, l.getBranchId()))
                .map(LoanSummaryResponse::from)
                .collect(Collectors.toList());
    }

    @GetMapping("/loans/{loanId}/collateral")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPLIANCE_OFFICER', 'BRANCH_MANAGER', 'LOAN_MANAGER', 'CSR')")
    @Operation(summary = "View collateral details of a loan (all staff roles)")
    public CollateralResponse viewCollateral(@PathVariable Long loanId) {
        return collateralRepository
                .findByLoanApplication_LoanId(loanId)
                .map(CollateralResponse::from)
                .orElse(null);
    }

    @GetMapping("/loans/{loanId}/audit")
    @PreAuthorize("hasAnyRole('ADMIN', 'COMPLIANCE_OFFICER', 'BRANCH_MANAGER', 'LOAN_MANAGER', 'CSR')")
    @Operation(summary = "View audit trail of a loan")
    public List<AuditLogResponse> auditTrail(@PathVariable Long loanId) {

        if (!loanRepository.existsById(loanId)) {
            throw new LoanNotFoundException("Loan not found");
        }

        return auditRepository.findByLoanIdOrderByTimestampDesc(loanId)
                .stream()
                .map(AuditLogResponse::from)
                .collect(Collectors.toList());
    }
}
