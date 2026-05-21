package com.cts.loanservice.repository;

import com.cts.loanservice.domain.Collateral;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CollateralRepository extends JpaRepository<Collateral, Long> {

    Optional<Collateral> findByLoanApplication_LoanId(Long loanId);
}
