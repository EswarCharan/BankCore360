-- ============================================
-- Flyway V1: Initial schema for Loan Module
-- ============================================

-- ===============================
-- LOAN APPLICATION
-- ===============================
CREATE TABLE loan_application (
                                  loan_id BIGINT PRIMARY KEY AUTO_INCREMENT,

                                  customer_id VARCHAR(50) NOT NULL,
                                  branch_id VARCHAR(50) NOT NULL,

                                  loan_type VARCHAR(50) NOT NULL,
                                  loan_state VARCHAR(50) NOT NULL,
                                  decision VARCHAR(50),

                                  loan_amount DECIMAL(15,2) NOT NULL,
                                  loan_tenure_months INT NOT NULL,
                                  interest_rate DECIMAL(5,2) NOT NULL,
                                  emi_amount DECIMAL(15,2) NOT NULL,
                                  risk_score INT,

    -- Snapshot attributes
                                  snapshot_monthly_income DECIMAL(15,2),
                                  snapshot_avg_monthly_balance DECIMAL(15,2),
                                  snapshot_existing_emi_total DECIMAL(15,2),
                                  snapshot_account_age_months INT,
                                  snapshot_salary_consistency_score INT,
                                  snapshot_low_balance_days INT,

                                  application_date DATETIME,
                                  decision_date DATETIME,

                                  created_at DATETIME NOT NULL,
                                  updated_at DATETIME
);

CREATE INDEX idx_loan_customer_id
    ON loan_application(customer_id);

CREATE INDEX idx_loan_state
    ON loan_application(loan_state);

-- ===============================
-- COLLATERAL (SECURED LOANS)
-- ===============================
CREATE TABLE collateral (
                            collateral_id BIGINT PRIMARY KEY AUTO_INCREMENT,

                            loan_id BIGINT NOT NULL,
                            collateral_type VARCHAR(50) NOT NULL,
                            collateral_value DECIMAL(15,2) NOT NULL,
                            collateral_threshold DECIMAL(5,2) NOT NULL,
                            ownership_verified BOOLEAN NOT NULL DEFAULT FALSE,

                            CONSTRAINT fk_collateral_loan
                                FOREIGN KEY (loan_id)
                                    REFERENCES loan_application(loan_id)
                                    ON DELETE CASCADE
);

-- ===============================
-- LOAN AUDIT LOG (COMPLIANCE)
-- ===============================
CREATE TABLE loan_audit_log (
                                audit_id BIGINT PRIMARY KEY AUTO_INCREMENT,

                                loan_id BIGINT NOT NULL,
                                action VARCHAR(100) NOT NULL,

                                old_state VARCHAR(50),
                                new_state VARCHAR(50),

                                performed_by VARCHAR(50) NOT NULL,
                                performed_role VARCHAR(100),
                                remarks VARCHAR(255),

                                timestamp DATETIME NOT NULL
);

CREATE INDEX idx_audit_loan
    ON loan_audit_log(loan_id);

CREATE INDEX idx_audit_time
    ON loan_audit_log(timestamp);

-- ===============================
-- LOAN RULE EVALUATION
-- ===============================
CREATE TABLE loan_rule_evaluation (
                                      evaluation_id BIGINT PRIMARY KEY AUTO_INCREMENT,

                                      loan_id BIGINT NOT NULL,
                                      rule_name VARCHAR(100) NOT NULL,
                                      rule_input TEXT,
                                      rule_result VARCHAR(100),
                                      score_contribution INT,

                                      evaluated_at DATETIME NOT NULL
);

CREATE INDEX idx_rule_eval_loan
    ON loan_rule_evaluation(loan_id);

-- ===============================
-- LOAN RULES CONFIG (ADMIN)
-- ===============================
CREATE TABLE loan_rules_config (
                                   rule_id BIGINT PRIMARY KEY AUTO_INCREMENT,

                                   rule_name VARCHAR(100) NOT NULL UNIQUE,
                                   description VARCHAR(255),
                                   enabled BOOLEAN NOT NULL,
                                   threshold_value VARCHAR(50),

                                   created_by VARCHAR(50),
                                   created_at DATETIME NOT NULL,
                                   updated_at DATETIME
);