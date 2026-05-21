package com.cts.loanservice.domain;

import com.cts.loanservice.domain.enums.CollateralType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Table(name = "collateral")
public class Collateral {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long collateralId;

    @Enumerated(EnumType.STRING)
    @Column(name = "collateral_type", nullable = false)
    private CollateralType collateralType;

    @Column(name = "collateral_value", nullable = false, precision = 15, scale = 2)
    private BigDecimal collateralValue;

    @Column(name = "collateral_threshold", nullable = false, precision = 5, scale = 2)
    private BigDecimal collateralThreshold;

    /**
     * Default = false
     * Can be set to true ONLY by CSR
     */
    @Column(name = "ownership_verified", nullable = false)
    private Boolean ownershipVerified = false;

    @Column(name = "status")
    private String status;

    /* ------------------- Relationship ------------------- */

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "loan_id", nullable = false)
    private LoanApplication loanApplication;

    /* ------------------- Audit ------------------- */

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    /* ------------------- JPA Hooks ------------------- */

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    /* ------------------- Getters & Setters ------------------- */
    // (Generate via IDE)
}
