package com.cts.loanservice.domain;

import com.cts.loanservice.domain.enums.LoanState;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(
        name = "loan_audit_log",
        indexes = {
                @Index(name = "idx_audit_loan", columnList = "loan_id"),
                @Index(name = "idx_audit_timestamp", columnList = "timestamp")
        }
)
public class LoanAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long auditId;

    @Column(name = "loan_id", nullable = false)
    private Long loanId;

    @Column(name = "action", nullable = false)
    private String action;

    @Enumerated(EnumType.STRING)
    @Column(name = "old_state", length = 50)
    private LoanState oldState;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_state", length = 50)
    private LoanState newState;

    @Column(name = "performed_by", nullable = false, length = 255)
    private String performedBy;

    @Column(name = "performed_role", length = 255)
    private String performedRole;

    @Column(name = "remarks", length = 500)
    private String remarks;

    @Column(name = "timestamp", nullable = false)
    private LocalDateTime timestamp;

    /* ------------------- JPA Hooks ------------------- */

    @PrePersist
    protected void onCreate() {
        this.timestamp = LocalDateTime.now();
    }

    /* ------------------- Getters & Setters ------------------- */
    // Generate via IDE
}
