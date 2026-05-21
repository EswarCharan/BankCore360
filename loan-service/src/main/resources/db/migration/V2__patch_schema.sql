-- ============================================================
-- V2: Fix column sizes in loan_audit_log and add columns
--     missing from V1 that the LoanApplication entity requires.
-- ============================================================

-- Fix audit log columns that may have been created too narrow
ALTER TABLE loan_audit_log
    MODIFY COLUMN old_state      VARCHAR(50)  NULL,
    MODIFY COLUMN new_state      VARCHAR(50)  NULL,
    MODIFY COLUMN performed_by   VARCHAR(255) NOT NULL,
    MODIFY COLUMN performed_role VARCHAR(255) NULL,
    MODIFY COLUMN remarks        VARCHAR(500) NULL;

-- Add missing loan_application columns (added to entity after V1)
ALTER TABLE loan_application
    ADD COLUMN IF NOT EXISTS evaluation_account_id   VARCHAR(50)    NULL,
    ADD COLUMN IF NOT EXISTS disbursement_account_id VARCHAR(50)    NULL,
    ADD COLUMN IF NOT EXISTS repayment_account_id    VARCHAR(50)    NULL,
    ADD COLUMN IF NOT EXISTS created_by              VARCHAR(255)   NULL,
    ADD COLUMN IF NOT EXISTS snapshot_bounce_count   INT            NULL,
    ADD COLUMN IF NOT EXISTS snapshot_max_bounce_streak INT         NULL,
    ADD COLUMN IF NOT EXISTS snapshot_salary_variance DECIMAL(5,2)  NULL,
    ADD COLUMN IF NOT EXISTS snapshot_inflow_variance DECIMAL(8,4)  NULL;
