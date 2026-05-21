package org.cts.transactionservice.repository;

import org.cts.transactionservice.entity.Transaction;
import org.cts.transactionservice.enums.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    // ── Account-specific queries ────────────────────────────────────────

    @Query("SELECT t FROM Transaction t WHERE t.fromAccountId = :accountId OR t.toAccountId = :accountId")
    List<Transaction> findAllByAccountId(@Param("accountId") Long accountId);

    List<Transaction> findByToAccountId(Long toAccountId);

    List<Transaction> findByFromAccountId(Long fromAccountId);

    @Query("SELECT t FROM Transaction t WHERE (t.fromAccountId = :accountId OR t.toAccountId = :accountId) AND t.createdAt BETWEEN :from AND :to")
    List<Transaction> findByAccountIdAndCreatedAtBetween(
            @Param("accountId") Long accountId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    @Query("SELECT t FROM Transaction t WHERE (t.fromAccountId = :accountId OR t.toAccountId = :accountId) AND t.transactionType = :type")
    List<Transaction> findByAccountIdAndType(
            @Param("accountId") Long accountId,
            @Param("type") TransactionType type);

    // ── User-specific queries (for CUSTOMER role using JWT userId) ──────────

    @Query("SELECT t FROM Transaction t WHERE t.fromUserId = :userId OR t.toUserId = :userId")
    List<Transaction> findAllByFromUserIdOrToUserId(@Param("userId") Long fromUserId, @Param("userId") Long toUserId);

    List<Transaction> findByToUserId(Long toUserId);

    List<Transaction> findByFromUserId(Long fromUserId);

    @Query("SELECT t FROM Transaction t WHERE (t.fromUserId = :userId OR t.toUserId = :userId) AND t.createdAt BETWEEN :from AND :to")
    List<Transaction> findByUserIdAndCreatedAtBetween(
            @Param("userId") Long userId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    @Query("SELECT t FROM Transaction t WHERE (t.fromUserId = :userId OR t.toUserId = :userId) AND t.transactionType = :type")
    List<Transaction> findByUserIdAndTransactionType(
            @Param("userId") Long userId,
            @Param("type") TransactionType type);

    // ── Reference number lookup ─────────────────────────────────────────────

    Optional<Transaction> findByReferenceNumber(String referenceNumber);

    // ── Branch-specific queries ──────────────────────────────────────────────

    @Query("SELECT t FROM Transaction t WHERE t.fromBranchId = :branchId OR t.toBranchId = :branchId")
    List<Transaction> findAllByBranchId(@Param("branchId") Long branchId);

    List<Transaction> findByFromBranchId(Long fromBranchId);

    List<Transaction> findByToBranchId(Long toBranchId);

    @Query("SELECT t FROM Transaction t WHERE (t.fromBranchId = :branchId OR t.toBranchId = :branchId) AND t.createdAt BETWEEN :from AND :to")
    List<Transaction> findByBranchIdAndCreatedAtBetween(
            @Param("branchId") Long branchId,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to);

    List<Transaction> findByCreatedAtBetween(LocalDateTime from, LocalDateTime to);

    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.fromAccountId = :accountId AND t.status = org.cts.transactionservice.enums.TransactionStatus.BOUNCED")
    long countBouncedByFromAccountId(@Param("accountId") Long accountId);
}
