package com.cts.loanservice.controller;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.dto.request.OfficerDecisionRequest;
import com.cts.loanservice.dto.response.LoanResponse;
import com.cts.loanservice.exception.InvalidLoanStateException;
import com.cts.loanservice.exception.LoanNotFoundException;
import com.cts.loanservice.exception.UnauthorizedActionException;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.security.RoleConstants;
import com.cts.loanservice.service.LoanDecisionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/officer")
@Tag(name = "Loan Officer Operations")
public class LoanOfficerController {

    private final LoanApplicationRepository loanRepository;
    private final LoanDecisionService loanDecisionService;
    private final RequestContext requestContext;

    public LoanOfficerController(
            LoanApplicationRepository loanRepository,
            LoanDecisionService loanDecisionService,
            RequestContext requestContext
    ) {
        this.loanRepository = loanRepository;
        this.loanDecisionService = loanDecisionService;
        this.requestContext = requestContext;
    }

    @GetMapping("/loans/review-queue")
    @PreAuthorize("hasRole('LOAN_MANAGER')")
    @Operation(summary = "Get loans needing manual review")
    public List<LoanResponse> reviewQueue() {

        if (!requestContext.hasRole(RoleConstants.LOAN_MANAGER)) {
            throw new UnauthorizedActionException("Only loan officers allowed");
        }

        return loanRepository.findByLoanState(LoanState.NEEDS_REVIEW)
                .stream()
                .map(LoanResponse::from)
                .collect(Collectors.toList());
    }

    @PostMapping("/loans/{loanId}/decision")
    @PreAuthorize("hasRole('LOAN_MANAGER')")
    @Operation(summary = "Approve or reject a loan under review")
    public void decideLoan(
            @PathVariable Long loanId,
            @RequestBody OfficerDecisionRequest request
    ) {

        LoanApplication loan = loanRepository.findById(loanId)
                .orElseThrow(() -> new LoanNotFoundException("Loan not found"));

        if (loan.getLoanState() != LoanState.NEEDS_REVIEW) {
            throw new InvalidLoanStateException("Loan is not eligible for officer decision");
        }

        loanDecisionService.officerDecision(
                loan,
                request.getDecision(),
                request.getRemarks()
        );
    }
}

