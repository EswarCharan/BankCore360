package org.cts.transactionservice.service;

import org.cts.transactionservice.dto.request.DepositRequest;
import org.cts.transactionservice.dto.request.TransactionRequest;
import org.cts.transactionservice.dto.response.TransactionResponse;
import org.cts.transactionservice.enums.TransactionType;

import java.time.LocalDateTime;
import java.util.List;

public interface TransactionService {

    TransactionResponse performTransaction(TransactionRequest request);

    /** CSR / BRANCH_MANAGER / ADMIN cash deposit into a customer's account. */
    TransactionResponse performDeposit(DepositRequest request);

    // ── Branch-scoped (staff) ─────────────────────────────────────────
    List<TransactionResponse> getBranchTransactionsByDateRange(Long branchId, LocalDateTime from, LocalDateTime to);

    List<TransactionResponse> getAllTransactionsByDateRange(LocalDateTime from, LocalDateTime to);

    List<TransactionResponse> getBranchTransactions(Long branchId);

    List<TransactionResponse> getBranchIncomingTransactions(Long branchId);

    List<TransactionResponse> getBranchOutgoingTransactions(Long branchId);

    List<TransactionResponse> getAllTransactions();

    // ── Account-scoped (staff) ────────────────────────────────────────
    List<TransactionResponse> getTransactionsByAccountId(Long accountId);

    // ── Customer-scoped user-level (no accountId required) ────────────
    List<TransactionResponse> getMyHistory();
    List<TransactionResponse> getMyIncomingTransactions();
    List<TransactionResponse> getMyOutgoingTransactions();
    List<TransactionResponse> getMyTransactionsByDateRange(LocalDateTime from, LocalDateTime to);
    List<TransactionResponse> getMyTransactionsByType(TransactionType type);

    // ── Customer-scoped account-specific (verified ownership) ─────────
    /** Returns ALL transactions touching the given account (sender or receiver). */
    List<TransactionResponse> getMyTransactionsByAccountId(Long accountId);

    /** Returns only INCOMING transactions to the given account. */
    List<TransactionResponse> getMyIncomingTransactionsByAccountId(Long accountId);

    /** Returns only OUTGOING transactions from the given account. */
    List<TransactionResponse> getMyOutgoingTransactionsByAccountId(Long accountId);

    /** Returns transactions for the account filtered by date range. */
    List<TransactionResponse> getMyTransactionsByAccountIdAndDateRange(
            Long accountId, LocalDateTime from, LocalDateTime to);

    /** Returns transactions for the account filtered by transaction type. */
    List<TransactionResponse> getMyTransactionsByAccountIdAndType(
            Long accountId, TransactionType type);

    List<TransactionResponse> getTransactionsByReferenceNumber(String referenceNumber);
}
