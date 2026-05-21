package com.cts.loanservice.controller;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.repository.CollateralRepository;
import com.cts.loanservice.repository.LoanApplicationRepository;
import com.cts.loanservice.repository.LoanAuditLogRepository;
import com.cts.loanservice.security.RequestContext;

import com.cts.loanservice.service.CollateralService;
import com.cts.loanservice.service.LoanApplicationService;
import com.cts.loanservice.service.LoanDecisionService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Optional;

import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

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
class LoanModuleControllerNegativeTest {

    @Autowired
    MockMvc mockMvc;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    LoanApplicationRepository loanRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    RequestContext requestContext;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanAuditLogRepository loanAuditLogRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private CollateralRepository collateralRepository;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private CollateralService collateralService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanApplicationService loanApplicationService;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private LoanDecisionService loanDecisionService;



    /* =================== VALIDATION =================== */

    @Test
    @WithMockUser(roles = "CSR")
    void applyLoan_badRequest_whenMissingFields() throws Exception {
        mockMvc.perform(post("/loans/apply")
                        .with(csrf())
                        .contentType("application/json")
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("VALIDATION_ERROR"));
    }

    /* =================== AUTHORIZATION =================== */

    @Test
    @WithMockUser(roles = "CSR")
    void csrEndpoint_forbidden_whenNotCsr() throws Exception {
        when(requestContext.hasRole("CSR")).thenReturn(false);

        mockMvc.perform(post("/csr/loans/1/collateral"))
                .andExpect(status().isForbidden());
    }

    /* =================== NOT FOUND =================== */

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void officerDecision_404_whenLoanNotFound() throws Exception {
        when(loanRepository.findById(1L)).thenReturn(Optional.empty());

        mockMvc.perform(post("/officer/loans/1/decision")
                        .with(csrf())
                        .contentType("application/json")
                        .content("""
                            { "decision":"AUTO_APPROVE", "remarks":"ok" }
                        """))
                .andExpect(status().isNotFound());
    }

    @Test
    @WithMockUser(roles = "CUSTOMER")
    void auditTrail_404_whenLoanMissing() throws Exception {
        when(loanRepository.existsById(99L)).thenReturn(false);

        mockMvc.perform(get("/admin/loans/99/audit"))
                .andExpect(status().isNotFound());
    }

    /* =================== INVALID ENUM =================== */

    @Test
    @WithMockUser(roles = "LOAN_OFFICER")
    void officerDecision_badRequest_whenInvalidEnum() throws Exception {

        when(loanRepository.findById(1L))
                .thenReturn(Optional.of(new LoanApplication()));

        mockMvc.perform(post("/officer/loans/1/decision")
                        .with(csrf())
                        .contentType("application/json")
                        .content("""
                        { "decision":"INVALID_ENUM", "remarks":"oops" }
                    """))
                .andExpect(status().isBadRequest());
    }

}