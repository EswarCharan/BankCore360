package com.cts.loanservice.service;

import com.cts.loanservice.client.CustomerProfileClient;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.dto.request.ApplyLoanRequest;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.security.RequestContext;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

@Service
public class LoanApplicationService {

    private final LoanApplicationRepository loanRepository;
    private final CustomerProfileClient customerClient;
    private final LoanApplicationAggregator aggregator;
    private final LoanDecisionService loanDecisionService;
    private final AuditService auditService;
    private final RequestContext requestContext;

    public LoanApplicationService(
            LoanApplicationRepository loanRepository,
            CustomerProfileClient customerClient,
            LoanApplicationAggregator aggregator,
            LoanDecisionService loanDecisionService,
            AuditService auditService,
            RequestContext requestContext
    ) {
        this.loanRepository = loanRepository;
        this.customerClient = customerClient;
        this.aggregator = aggregator;
        this.loanDecisionService = loanDecisionService;
        this.auditService = auditService;
        this.requestContext = requestContext;
    }

    @Transactional
    public LoanApplication applyLoan(ApplyLoanRequest request) {

        String userId = requestContext.getUserId();

        var customerProfileResponse = customerClient.getCustomerByUserId(userId);
        var customerProfile = customerProfileResponse != null ? customerProfileResponse.data : null;
        if (customerProfile == null
                || (!"VERIFIED".equalsIgnoreCase(customerProfile.kycStatus)
                    && !"APPROVED".equalsIgnoreCase(customerProfile.kycStatus))) {
            throw new IllegalStateException("Customer KYC is not verified");
        }

        String customerId = customerProfile.customerId != null
                ? customerProfile.customerId.toString()
                : userId;

        String branchId = customerProfile.branchId != null
                ? customerProfile.branchId.toString()
                : requestContext.getBranchId();
        if (branchId == null) {
            throw new IllegalStateException(
                    "Customer is not associated with any branch — cannot apply for loan.");
        }

        // The aggregator does all the heavy composition:
        // resolves account profile, pulls transaction metrics, looks up policy rate,
        // computes EMI, attaches collateral, populates every snapshot field.
        LoanApplication loan = aggregator.assemble(request, customerId, branchId);
        loan.setLoanState(LoanState.SUBMITTED);

        LoanApplication savedLoan = loanRepository.save(loan);

        auditService.audit(
                savedLoan.getLoanId(),
                "LOAN_APPLIED",
                null,
                LoanState.SUBMITTED,
                "Loan application submitted"
        );

        loanDecisionService.evaluateAndDecide(savedLoan);

        return savedLoan;
    }
}
