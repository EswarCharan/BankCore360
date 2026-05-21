package org.cts.authservice.modules.branch.entity;

import jakarta.persistence.*;
import lombok.*;
import org.cts.authservice.modules.auditlogs.Auditable;

/**
 * Represents a bank branch.
 * Used for organizing users and localized operations.
 */
@Entity
@Table(
        name = "branches",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "code")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Branch extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Unique branch code (e.g., "BR001") */
    @Column(nullable = false, unique = true, length = 50)
    private String code;

    /** Branch name */
    @Column(nullable = false, length = 150)
    private String name;

    /** City where branch is located */
    @Column(length = 100)
    private String city;

    /** State or region */
    @Column(length = 100)
    private String state;

    /** Postal code */
    @Column(length = 20)
    private String postalCode;

    /** Contact phone number */
    @Column(length = 20)
    private String phone;

    /** Branch email */
    @Column(length = 150)
    private String email;

    /** Whether branch is active */
    @Column(nullable = false)
    @Builder.Default
    private Boolean isActive = true;
}


