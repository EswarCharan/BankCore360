package com.cts.loanservice.service;

import com.cts.loanservice.client.AccountClient;
import com.cts.loanservice.client.CustomerProfileClient;
import com.cts.loanservice.client.TransactionSummaryClient;
import com.cts.loanservice.domain.Collateral;
import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.domain.enums.LoanState;
import com.cts.loanservice.dto.request.ApplyLoanRequest;
import com.cts.loanservice.exception.InvalidLoanStateException;
import com.cts.loanservice.repository.CollateralRepository;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.security.RoleConstants;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.context.TestPropertySource;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/**
 * ✅ PURE SERVICE TESTS
 * ✅ NO Spring context
 * ✅ FULLY aligned with real domain & services
 */
@ExtendWith(MockitoExtension.class)

@TestPropertySource(properties = {
        "services.account.url=http://localhost",
        "services.customer-profile.url=http://localhost",
        "services.transaction.url=http://localhost"
})

class LoanModuleServiceTest {

    /* ===================== COMMON MOCKS ===================== */

    @Mock
    LoanApplicationRepository loanRepository;

    @Mock
    CollateralRepository collateralRepository;

    @Mock
    AuditService auditService;

    @Mock
    LoanDecisionService loanDecisionService;

    @Mock
    RequestContext requestContext;

    /* ===================== SERVICES ===================== */

    @InjectMocks
    LoanApplicationService loanApplicationService;

    @InjectMocks
    LoanDecisionService loanDecisionServiceReal;

    @InjectMocks
    CollateralService collateralService;

    @Mock
    CustomerProfileClient customerClient;

    @Mock
    AccountClient accountClient;

    @Mock
    TransactionSummaryClient transactionClient;

    /* =========================================================
       LoanApplicationService
       ========================================================= */

    @Test
    void applyLoan_shouldCreateLoan_inSubmittedState() {

        when(requestContext.getUserId()).thenReturn("CUST1");
        when(requestContext.getBranchId()).thenReturn("BR001");

        /* ================= CUSTOMER PROFILE ================= */

        CustomerProfileClient.CustomerProfileResponse customerProfile =
                new CustomerProfileClient.CustomerProfileResponse();
        customerProfile.kycStatus = "VERIFIED";

        when(customerClient.getCustomerProfile("CUST1"))
                .thenReturn(customerProfile);

        /* ================= ACCOUNT SUMMARY ================= */

        AccountClient.AccountSummaryResponse accountSummary =
                new AccountClient.AccountSummaryResponse();
        accountSummary.accountStatus = "ACTIVE";
        accountSummary.accountType = "SALARY";
        accountSummary.avgMonthlyBalance = BigDecimal.valueOf(50000);
        accountSummary.existingLoanEmiTotal = BigDecimal.ZERO;
        accountSummary.lowBalanceDays = 0;
        accountSummary.accountOpenDate = "2020-01-01";

        when(accountClient.getAccountSummary("ACC1"))
                .thenReturn(accountSummary);

        /* ================= TRANSACTION SUMMARY ================= */

        TransactionSummaryClient.TransactionSummaryResponse txnSummary =
                new TransactionSummaryClient.TransactionSummaryResponse();
        txnSummary.salaryAverageAmount = BigDecimal.valueOf(60000);
        txnSummary.salaryVariance = BigDecimal.ZERO;
        txnSummary.salaryCreditCount = 6;

        when(transactionClient.getTransactionSummary("ACC1"))
                .thenReturn(txnSummary);

        /* ================= DECISION ENGINE ================= */

        doNothing().when(loanDecisionService).evaluateAndDecide(any());

        when(loanRepository.save(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        /* ================= REQUEST ================= */

        ApplyLoanRequest request = new ApplyLoanRequest();
        request.setAccountId("ACC1");
        request.setLoanAmount(BigDecimal.valueOf(50000));
        request.setLoanTenureMonths(12);
        request.setInterestRate(BigDecimal.valueOf(10));
        request.setEmiAmount(BigDecimal.valueOf(4500));

        /* ================= EXECUTE ================= */

        LoanApplication loan = loanApplicationService.applyLoan(request);

        /* ================= ASSERT ================= */

        assertEquals("CUST1", loan.getCustomerId());
        assertEquals(LoanState.SUBMITTED, loan.getLoanState());

        verify(loanRepository).save(any(LoanApplication.class));
        verify(auditService).audit(
                anyLong(),
                eq("LOAN_APPLIED"),
                isNull(),
                eq(LoanState.SUBMITTED),
                any()
        );
    }

    /* =========================================================
       LoanDecisionService
       ========================================================= */

    @Test
    void officerDecision_autoApprove_shouldMoveToAutoApproved() {

        LoanApplication loan = new LoanApplication();
        loan.setLoanId(1L);
        loan.setLoanState(LoanState.NEEDS_REVIEW);

        loanDecisionServiceReal.officerDecision(
                loan,
                DecisionType.AUTO_APPROVE,
                "auto approved"
        );

        assertEquals(LoanState.OFFICER_APPROVED, loan.getLoanState());
        verify(loanRepository).save(loan);
        verify(auditService).audit(anyLong(), any(), any(), any(), any());
    }

    @Test
    void officerDecision_autoReject_shouldMoveToAutoRejected() {

        LoanApplication loan = new LoanApplication();
        loan.setLoanState(LoanState.NEEDS_REVIEW);

        loanDecisionServiceReal.officerDecision(
                loan,
                DecisionType.AUTO_REJECT,
                "auto rejected"
        );

        assertEquals(LoanState.OFFICER_REJECTED, loan.getLoanState());
        verify(loanRepository).save(loan);
    }

    @Test
    void officerDecision_invalidState_shouldThrowException() {

        LoanApplication loan = new LoanApplication();
        loan.setLoanState(LoanState.SUBMITTED);

        assertThrows(
                InvalidLoanStateException.class,
                () -> loanDecisionServiceReal.officerDecision(
                        loan,
                        DecisionType.AUTO_APPROVE,
                        "invalid transition"
                )
        );

        verify(loanRepository, never()).save(any());
    }

    /* =========================================================
       CollateralService
       ========================================================= */

    @Test
    void verifyOwnership_shouldVerifyCollateral_andTriggerReevaluation() {

        when(requestContext.hasRole(RoleConstants.CSR)).thenReturn(true);

        LoanApplication loan = new LoanApplication();
        loan.setLoanId(1L);
        loan.setLoanState(LoanState.NEEDS_REVIEW);

        Collateral collateral = new Collateral();
        collateral.setOwnershipVerified(false);

        when(loanRepository.findById(1L)).thenReturn(Optional.of(loan));
        when(collateralRepository.findByLoanApplication_LoanId(1L))
                .thenReturn(Optional.of(collateral));

        collateralService.verifyOwnership(1L);

        assertTrue(collateral.getOwnershipVerified());

        verify(collateralRepository).save(collateral);
        verify(auditService).audit(
                eq(1L),
                eq("COLLATERAL_OWNERSHIP_VERIFIED"),
                eq(LoanState.NEEDS_REVIEW),
                eq(LoanState.NEEDS_REVIEW),
                any()
        );

        verify(loanDecisionService).evaluateAndDecide(loan);
    }

    @Test
    void verifyOwnership_notCsr_shouldThrowSecurityException() {

        when(requestContext.hasRole(RoleConstants.CSR)).thenReturn(false);

        assertThrows(
                SecurityException.class,
                () -> collateralService.verifyOwnership(1L)
        );

        verifyNoInteractions(collateralRepository);
        verifyNoInteractions(loanDecisionService);
    }
}

