package org.cts.customerservice.repository;

import java.time.LocalDateTime;

/**
 * Native-SQL projection used to fetch soft-deleted customers WITH their
 * customer_details row joined in. Bypasses the @SQLRestriction("is_deleted=false")
 * filter that Hibernate would otherwise apply to CustomerInfo when loaded
 * through the Customer entity's @OneToOne mapping.
 */
public interface DeletedCustomerView {
    Long getCustomerId();
    String getFirstName();
    String getLastName();
    String getEmail();
    String getPhoneNumber();
    String getKycStatus();
    Boolean getIsDeleted();
    LocalDateTime getDeletedAt();
    String getDeletedBy();
    LocalDateTime getCreatedAt();
}
