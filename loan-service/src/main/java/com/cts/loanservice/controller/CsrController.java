package com.cts.loanservice.controller;

import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanType;
import com.cts.loanservice.dto.request.CollateralRequest;
import com.cts.loanservice.dto.response.CsrCollateralResponse;
import com.cts.loanservice.exception.LoanNotFoundException;
import com.cts.loanservice.exception.UnauthorizedActionException;
import com.cts.loanservice.policy.CollateralPolicy;
import com.cts.loanservice.repository.CollateralRepository;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.security.RoleConstants;
import com.cts.loanservice.service.CollateralService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/csr")
@Tag(name = "CSR Operations", description = "Customer Service Rep collateral operations")
public class CsrController {

    private final CollateralRepository collateralRepository;
    private final LoanApplicationRepository loanRepository;
    private final CollateralService collateralService;
    private final CollateralPolicy collateralPolicy;
    private final RequestContext requestContext;

    public CsrController(
            CollateralRepository collateralRepository,
            LoanApplicationRepository loanRepository,
            CollateralService collateralService,
            CollateralPolicy collateralPolicy,
            RequestContext requestContext
    ) {
        this.collateralRepository = collateralRepository;
        this.loanRepository = loanRepository;
        this.collateralService = collateralService;
        this.collateralPolicy = collateralPolicy;
        this.requestContext = requestContext;
    }

    @PostMapping("/loans/{loanId}/collateral")
    @PreAuthorize("hasRole('CSR')")
    @Operation(summary = "Add or update collateral for a loan")
    public CsrCollateralResponse addOrUpdateCollateral(
            @PathVariable Long loanId,
            @RequestBody CollateralRequest request
    ) {

        if (!requestContext.hasRole(RoleConstants.CSR)) {
            throw new UnauthorizedActionException("Only CSR can manage collateral");
        }

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new LoanNotFoundException("Loan not found"));

        rejectIfSalaryUnsecured(loan);

        Collateral collateral = collateralRepository
                .findByLoanApplication_LoanId(loanId)
                .orElse(new Collateral());

        collateral.setCollateralType(request.getCollateralType());
        collateral.setCollateralValue(request.getCollateralValue());
        // Threshold is policy data — server-derived from the type, never client-supplied.
        collateral.setCollateralThreshold(collateralPolicy.thresholdFor(request.getCollateralType()));
        collateral.setLoanApplication(loan);

        return CsrCollateralResponse.from(collateralRepository.save(collateral));
    }

    @PostMapping("/loans/{loanId}/collateral/verify")
    @PreAuthorize("hasRole('CSR')")
    @Operation(summary = "Verify collateral ownership (CSR only)")
    public void verifyOwnership(@PathVariable Long loanId) {
        rejectIfSalaryUnsecured(requireLoan(loanId));
        collateralService.verifyOwnership(loanId);
    }

    @PostMapping("/loans/{loanId}/collateral/reject")
    @PreAuthorize("hasRole('CSR')")
    @Operation(summary = "Reject collateral ownership claim (CSR only)")
    public void rejectOwnership(
            @PathVariable Long loanId,
            @RequestParam(required = false) String reason
    ) {
        rejectIfSalaryUnsecured(requireLoan(loanId));
        collateralService.rejectOwnership(loanId, reason);
    }

    @GetMapping("/loans/{loanId}/collateral")
    @PreAuthorize("hasRole('CSR')")
    @Operation(summary = "View collateral details of a loan")
    public CsrCollateralResponse viewCollateral(@PathVariable Long loanId) {

        rejectIfSalaryUnsecured(requireLoan(loanId));

        return collateralRepository
                .findByLoanApplication_LoanId(loanId)
                .map(CsrCollateralResponse::from)
                .orElseThrow(() -> new LoanNotFoundException("Collateral not found"));
    }

    private LoanApplication requireLoan(Long loanId) {
        return loanRepository.findById(loanId)
                .orElseThrow(() -> new LoanNotFoundException("Loan not found"));
    }

    private void rejectIfSalaryUnsecured(LoanApplication loan) {
        if (loan.getLoanType() == LoanType.SALARY_UNSECURED) {
            throw new UnauthorizedActionException(
                    "Salary Unsecured loans have no collateral — operation not permitted.");
        }
    }
}
