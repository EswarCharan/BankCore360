package com.cts.loanservice.repository;

import com.cts.loanservice.domain.LoanApplication;
import com.cts.loanservice.domain.enums.LoanState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LoanApplicationRepository extends JpaRepository<LoanApplication, Long> {

    Optional<LoanApplication> findByLoanId(Long loanId);

    List<LoanApplication> findByCustomerId(String customerId);

    List<LoanApplication> findByRepaymentAccountId(String repaymentAccountId);

    List<LoanApplication> findByLoanState(LoanState loanState);

    List<LoanApplication> findByCustomerIdAndLoanState(String customerId, LoanState loanState);
}