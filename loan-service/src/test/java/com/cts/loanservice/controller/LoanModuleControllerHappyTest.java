package com.cts.loanservice.controller;

import com.cts.loanservice.domain.*;
import com.cts.loanservice.domain.enums.*;
import com.cts.loanservice.repository.*;
import com.cts.loanservice.security.RequestContext;
import com.cts.loanservice.service.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * ✅ HAPPY PATH CONTROLLER TEST
 * ✅ Security disabled intentionally
 * ✅ Covers ALL endpoints
 * ✅ Spring Boot 3.4.x compatible
 */
@WebMvcTest(controllers = {
        LoanController.class,
        CsrController.class,
        LoanOfficerController.class,
        AdminController.class
})
@TestPropertySource(properties = {
        "services.account.url=http://localhost",
        "services.customer-profile.url=http://localhost",
        "services.transaction.url=http://localhost"
})

@Import(LoanModuleControllerHappyTest.TestSecurityConfig.class)
class LoanModuleControllerHappyTest {

    @Autowired
    private MockMvc mockMvc;

    /* ===================== MOCKITO BEANS ===================== */

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanApplicationService loanApplicationService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanDecisionService loanDecisionService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private CollateralService collateralService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanApplicationRepository loanRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private CollateralRepository collateralRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanAuditLogRepository auditRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private RequestContext requestContext;

    /* ===================== CUSTOMER ===================== */

    @Test
    void applyLoan_ok() throws Exception {
        LoanApplication loan = new LoanApplication();
        loan.setLoanId(1L);

        when(loanApplicationService.applyLoan(any()))
                .thenReturn(loan);

        mockMvc.perform(post("/loans/apply")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                              "accountId":"ACC1",
                              "loanAmount":50000,
                              "loanTenureMonths":12,
                              "interestRate":10,
                               "emiAmount":4500
                            }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.loanId").value(1));
    }

    @Test
    void getMyLoans_ok() throws Exception {
        when(requestContext.getUserId()).thenReturn("CUST1");

        LoanApplication loan = new LoanApplication();
        loan.setLoanId(2L);

        when(loanRepository.findByCustomerId("CUST1"))
                .thenReturn(List.of(loan));

        mockMvc.perform(get("/loans/my"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].loanId").value(2));
    }

    /* ===================== CSR ===================== */

    @Test
    void addCollateral_ok() throws Exception {
        when(requestContext.hasRole("CSR")).thenReturn(true);
        when(loanRepository.findById(1L))
                .thenReturn(Optional.of(new LoanApplication()));
        when(collateralRepository.save(any()))
                .thenReturn(new Collateral());

        mockMvc.perform(post("/csr/loans/1/collateral")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                              "collateralType":"GOLD",
                              "collateralValue":100000,
                              "collateralThreshold":0.75
                            }
                        """))
                .andExpect(status().isOk());
    }

    @Test
    void verifyCollateral_ok() throws Exception {
        mockMvc.perform(post("/csr/loans/1/collateral/verify"))
                .andExpect(status().isOk());

        verify(collateralService).verifyOwnership(1L);
    }

    /* ===================== LOAN OFFICER ===================== */

    @Test
    void reviewQueue_ok() throws Exception {
        when(requestContext.hasRole("LOAN_OFFICER")).thenReturn(true);

        LoanApplication loan = new LoanApplication();
        loan.setLoanState(LoanState.NEEDS_REVIEW);

        when(loanRepository.findByLoanState(LoanState.NEEDS_REVIEW))
                .thenReturn(List.of(loan));

        mockMvc.perform(get("/officer/loans/review-queue"))
                .andExpect(status().isOk());
    }

    @Test
    void officerDecision_ok() throws Exception {
        LoanApplication loan = new LoanApplication();
        loan.setLoanState(LoanState.NEEDS_REVIEW);

        when(loanRepository.findById(1L))
                .thenReturn(Optional.of(loan));

        mockMvc.perform(post("/officer/loans/1/decision")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                              "decision":"AUTO_APPROVE",
                              "remarks":"approved"
                            }
                        """))
                .andExpect(status().isOk());

        verify(loanDecisionService)
                .officerDecision(eq(loan), eq(DecisionType.AUTO_APPROVE), any());
    }

    /* ===================== ADMIN ===================== */

    @Test
    void viewAllLoans_ok() throws Exception {
        LoanApplication loan = new LoanApplication();
        loan.setLoanId(99L);

        when(loanRepository.findAll())
                .thenReturn(List.of(loan));

        mockMvc.perform(get("/admin/loans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].loanId").value(99));
    }

    @Test
    void auditTrail_ok() throws Exception {
        when(loanRepository.existsById(1L)).thenReturn(true);
        when(auditRepository.findByLoanIdOrderByTimestampDesc(1L))
                .thenReturn(List.of());

        mockMvc.perform(get("/admin/loans/1/audit"))
                .andExpect(status().isOk());
    }

    /* ===================== TEST SECURITY CONFIG ===================== */

    @TestConfiguration
    static class TestSecurityConfig {

        @Bean
        SecurityFilterChain testSecurityFilterChain(
                org.springframework.security.config.annotation.web.builders.HttpSecurity http
        ) throws Exception {

            http
                    .csrf(csrf -> csrf.disable())
                    .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());

            return http.build();
        }
    }
}

