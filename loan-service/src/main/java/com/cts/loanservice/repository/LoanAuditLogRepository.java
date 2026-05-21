package com.cts.loanservice.repository;

import com.cts.loanservice.domain.LoanAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LoanAuditLogRepository extends JpaRepository<LoanAuditLog, Long> {

    List<LoanAuditLog> findByLoanIdOrderByTimestampDesc(Long loanId);
}