package org.cts.bankcore360.account.entity;

import jakarta.persistence.*;
import lombok.*;
import org.cts.bankcore360.account.common.Auditable;
import org.cts.bankcore360.account.enums.AccountRequestStatus;
import org.cts.bankcore360.account.enums.AccountType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "account_opening_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccountOpeningRequest extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_type", nullable = false, length = 20)
    private AccountType accountType;

    @Column(name = "branch_id", nullable = false)
    private Long branchId;

    @Column(name = "initial_deposit")
    @Builder.Default
    private Double initialDeposit = 0.0;

    @Column(name = "created_account_id")
    private Long createdAccountId;

    @Enumerated(EnumType.STRING)
    @Column(name = "request_status", nullable = false, length = 20)
    @Builder.Default
    private AccountRequestStatus requestStatus = AccountRequestStatus.PENDING;

    @Column(name = "actioned_by", length = 150)
    private String actionedBy;

    @Column(name = "rejection_reason", length = 500)
    private String rejectionReason;

    @Column(name = "actioned_at")
    private LocalDateTime actionedAt;

    @Column(name = "monthly_income", precision = 15, scale = 2)
    private BigDecimal monthlyIncome;
}
