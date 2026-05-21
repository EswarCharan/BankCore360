-- ============================================================
-- V3: Convert ENUM columns in loan_application to VARCHAR.
--     Hibernate 6 may create these as MySQL ENUM types, which
--     rejects new enum values (e.g. COLLATERAL_REJECTED) with
--     SQL Error 1265. Replacing with VARCHAR(50) fixes this.
-- ============================================================

ALTER TABLE loan_application
    MODIFY COLUMN loan_state VARCHAR(50) NOT NULL,
    MODIFY COLUMN decision   VARCHAR(50) NULL,
    MODIFY COLUMN loan_type  VARCHAR(50) NOT NULL;
