package org.cts.bankcore360.account.repository;

import org.cts.bankcore360.account.entity.Account;
import org.cts.bankcore360.account.enums.AccountStatus;
import org.cts.bankcore360.account.enums.AccountType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByAccountNumber(String accountNumber);
    List<Account> findByCustomerId(Long customerId);
    List<Account> findByBranchId(Long branchId);
    List<Account> findByStatus(AccountStatus status);
    boolean existsByAccountNumber(String accountNumber);
    boolean existsByCustomerIdAndAccountType(Long customerId, AccountType accountType);
    boolean existsByCustomerIdAndAccountTypeAndStatusNot(Long customerId, AccountType accountType, AccountStatus status);
}
