package org.cts.bankcore360.account.repository;

import org.cts.bankcore360.account.entity.AccountOpeningRequest;
import org.cts.bankcore360.account.enums.AccountRequestStatus;
import org.cts.bankcore360.account.enums.AccountType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AccountOpeningRequestRepository extends JpaRepository<AccountOpeningRequest, Long> {

    List<AccountOpeningRequest> findByCustomerId(Long customerId);
    List<AccountOpeningRequest> findByBranchId(Long branchId);
    List<AccountOpeningRequest> findByBranchIdAndRequestStatus(Long branchId, AccountRequestStatus status);
    boolean existsByCustomerIdAndAccountTypeAndRequestStatus(Long customerId, AccountType accountType, AccountRequestStatus status);
}
