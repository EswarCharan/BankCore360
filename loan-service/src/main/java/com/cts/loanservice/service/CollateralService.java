package com.cts.loanservice.service;

import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.repository.CollateralRepository;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.security.RoleConstants;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

@Service
public class CollateralService {

    private final CollateralRepository collateralRepository;
    private final LoanApplicationRepository loanRepository;
    private final LoanDecisionService loanDecisionService;
    private final AuditService auditService;
    private final RequestContext requestContext;

    public CollateralService(
            CollateralRepository collateralRepository,
            LoanApplicationRepository loanRepository,
            LoanDecisionService loanDecisionService,
            AuditService auditService,
            RequestContext requestContext
    ) {
        this.collateralRepository = collateralRepository;
        this.loanRepository = loanRepository;
        this.loanDecisionService = loanDecisionService;
        this.auditService = auditService;
        this.requestContext = requestContext;
    }

    /**
     * CSR rejects collateral ownership claim.
     */
    @Transactional
    public void rejectOwnership(Long loanId, String reason) {

        if (!requestContext.hasRole(RoleConstants.CSR)) {
            throw new SecurityException("Only CSR can reject collateral ownership");
        }

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found"));

        Collateral collateral = collateralRepository
                .findByLoanApplication_LoanId(loanId)
                .orElseThrow(() -> new IllegalStateException("Collateral not found"));

        collateral.setOwnershipVerified(false);
        collateralRepository.save(collateral);

        LoanState previousState = loan.getLoanState();
        loan.setLoanState(LoanState.COLLATERAL_REJECTED);
        loanRepository.save(loan);

        auditService.audit(
                loanId,
                "COLLATERAL_OWNERSHIP_REJECTED",
                previousState,
                LoanState.COLLATERAL_REJECTED,
                reason != null && !reason.isBlank() ? reason : "Collateral ownership rejected by CSR"
        );
    }

    /**
     * CSR verifies collateral ownership.
     */
    @Transactional
    public void verifyOwnership(Long loanId) {

        if (!requestContext.hasRole(RoleConstants.CSR)) {
            throw new SecurityException("Only CSR can verify collateral ownership");
        }

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new IllegalArgumentException("Loan not found"));

        Collateral collateral = collateralRepository
                .findByLoanApplication_LoanId(loanId)
                .orElseThrow(() -> new IllegalStateException("Collateral not found"));

        if (Boolean.TRUE.equals(collateral.getOwnershipVerified())) {
            return; // idempotent
        }

        collateral.setOwnershipVerified(true);
        collateralRepository.save(collateral);

        auditService.audit(
                loanId,
                "COLLATERAL_OWNERSHIP_VERIFIED",
                loan.getLoanState(),
                loan.getLoanState(),
                "Collateral ownership verified by CSR"
        );

        // Re-evaluate loan now that collateral is verified
        loanDecisionService.evaluateAndDecide(loan);
    }
}


