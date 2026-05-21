package com.cts.loanservice.integration;

import com.cts.loanservice.client.AccountClient;
import com.cts.loanservice.client.CustomerProfileClient;
import com.cts.loanservice.client.TransactionSummaryClient;
import com.cts.loanservice.domain.enums.DecisionType;
import com.cts.loanservice.rules.RuleEngineService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * ✅ FULL END-TO-END INTEGRATION TEST
 * ✅ Single file
 * ✅ Real Spring context
 * ✅ Real security
 * ✅ External systems mocked
 */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:loan-db;DB_CLOSE_DELAY=-1",
        "spring.datasource.driverClassName=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.flyway.enabled=false" // enable if you want Flyway tested
})
@TestPropertySource(properties = {
        "services.account.url=http://localhost",
        "services.customer-profile.url=http://localhost",
        "services.transaction.url=http://localhost"
})
class LoanModuleIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    /* ===================== EXTERNAL DEPENDENCIES ===================== */

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private CustomerProfileClient customerProfileClient;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private AccountClient accountClient;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private TransactionSummaryClient transactionSummaryClient;

    @org.springframework.test.context.bean.override.mockito.MockitoBean
    private RuleEngineService ruleEngineService;

    /* =========================================================
       HAPPY PATH – FULL LOAN FLOW
       ========================================================= */

    @Test
    @WithMockUser(username = "CUST1", roles = "CUSTOMER")
    void fullLoanApplicationFlow_shouldSucceed() throws Exception {

        /* ---------- Customer profile ---------- */
        var profile =
                new CustomerProfileClient.CustomerProfileResponse();
        profile.kycStatus = "VERIFIED";

        when(customerProfileClient.getCustomerProfile("CUST1"))
                .thenReturn(profile);

        /* ---------- Account summary ---------- */
        var accountSummary =
                new AccountClient.AccountSummaryResponse();
        accountSummary.accountStatus = "ACTIVE";
        accountSummary.accountType = "SALARY";
        accountSummary.avgMonthlyBalance = BigDecimal.valueOf(50000);
        accountSummary.existingLoanEmiTotal = BigDecimal.ZERO;
        accountSummary.lowBalanceDays = 0;
        accountSummary.accountOpenDate = "2020-01-01";

        when(accountClient.getAccountSummary("ACC1"))
                .thenReturn(accountSummary);

        /* ---------- Transaction summary ---------- */
        var txnSummary =
                new TransactionSummaryClient.TransactionSummaryResponse();
        txnSummary.salaryAverageAmount = BigDecimal.valueOf(60000);
        txnSummary.salaryVariance = BigDecimal.ZERO;
        txnSummary.salaryCreditCount = 6;

        when(transactionSummaryClient.getTransactionSummary("ACC1"))
                .thenReturn(txnSummary);

        /* ---------- Rule engine decision ---------- */
        when(ruleEngineService.evaluate(any()))
                .thenReturn(
                        new RuleEngineService.RuleResult(
                                DecisionType.NEEDS_REVIEW,
                                45
                        )
                );

        /* ========================================================= */

        mockMvc.perform(post("/loans/apply")
                        .with(csrf())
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
                .andExpect(jsonPath("$.loanState").value("NEEDS_REVIEW"));
    }

    /* =========================================================
       OFFICER DECISION – END TO END
       ========================================================= */

    @Test
    @WithMockUser(username = "OFF1", roles = "LOAN_OFFICER")
    void officerDecision_shouldApproveLoan() throws Exception {

        // Assume loan ID 1 exists due to previous test or data.sql
        mockMvc.perform(post("/officer/loans/1/decision")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                              "decision":"AUTO_APPROVE",
                              "remarks":"approved"
                            }
                        """))
                .andExpect(status().isOk());
    }

    /* =========================================================
       SECURITY CHECK
       ========================================================= */

    @Test
    void adminEndpoint_shouldBeUnauthorized() throws Exception {

        mockMvc.perform(get("/admin/loans"))
                .andExpect(status().isUnauthorized());
    }
}

