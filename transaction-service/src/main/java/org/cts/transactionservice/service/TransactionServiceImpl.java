package org.cts.transactionservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.transactionservice.dto.request.BalanceUpdateRequest;
import org.cts.transactionservice.dto.request.DepositRequest;
import org.cts.transactionservice.dto.request.TransactionRequest;
import org.cts.transactionservice.dto.response.AccountDto;
import org.cts.transactionservice.dto.response.TransactionResponse;
import org.cts.transactionservice.entity.Transaction;
import org.cts.transactionservice.enums.TransactionStatus;
import org.cts.transactionservice.enums.TransactionType;
import org.cts.transactionservice.exception.AccountOwnershipException;
import org.cts.transactionservice.exception.BranchAccessDeniedException;
import org.cts.transactionservice.exception.BranchNotFoundException;
import org.cts.transactionservice.exception.InvalidTransactionException;
import org.cts.transactionservice.mapper.AccountMapper;
import org.cts.transactionservice.notification.NotificationEvent;
import org.cts.transactionservice.notification.NotificationEventProducer;
import org.cts.transactionservice.repository.TransactionRepository;
import org.cts.transactionservice.security.SecurityUtils;
import org.cts.transactionservice.clients.AccountServiceClient;
import org.cts.transactionservice.clients.BranchServiceClient;
import org.cts.transactionservice.clients.LoanServiceSignalClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountServiceClient accountServiceClient;
    private final BranchServiceClient branchServiceClient;
    private final AccountMapper accountMapper;
    private final SecurityUtils securityUtils;
    private final NotificationEventProducer notificationEventProducer;
    private final LoanServiceSignalClient loanServiceSignalClient;

    @Override
    @Transactional
    public TransactionResponse performTransaction(TransactionRequest request) {
        Long currentUserId = securityUtils.getCurrentUserId();
        log.info("Performing {} transaction: account {} -> account {}",
                request.getTransactionType(), request.getFromAccountId(), request.getToAccountId());

        AccountDto fromAccount = accountMapper.toAccountDto(accountServiceClient.getAccountById(request.getFromAccountId()).getData());
        AccountDto toAccount = accountMapper.toAccountDto(accountServiceClient.getAccountById(request.getToAccountId()).getData());

        // For CUSTOMER role, verify account ownership using userId from JWT
        if (securityUtils.hasRole("CUSTOMER")) {
            Long accountUserId = fromAccount.getUserId();
            if (accountUserId != null && !accountUserId.equals(currentUserId)) {
                throw new AccountOwnershipException(
                        "You can only perform transactions from your own account");
            }
        }

        // Branch existence was already validated when the account was opened
        // (account-service holds branchId FK). Skip the redundant cross-service
        // call to keep this code path independent of branch-service availability.
        try {
            if (!branchServiceClient.branchExists(fromAccount.getBranchId())) {
                throw new BranchNotFoundException("Branch not found: " + fromAccount.getBranchId());
            }
        } catch (BranchNotFoundException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Branch existence check skipped for branchId={} (service unreachable: {})",
                    fromAccount.getBranchId(), e.getMessage());
        }

        if (request.getTransactionType() == TransactionType.TRANSFER) {
            validateTransfer(fromAccount, toAccount);
        } else if (request.getTransactionType() == TransactionType.SELF_TRANSFER) {
            validateSelfTransfer(fromAccount, toAccount, request);
        }

        String hardFailReason = validateHardFailure(fromAccount);
        boolean insufficientBalance = hardFailReason == null
                && fromAccount.getBalance() != null
                && fromAccount.getBalance().compareTo(request.getAmount()) < 0;

        Transaction transaction = Transaction.builder()
                .referenceNumber(generateReferenceNumber())
                .fromAccountId(request.getFromAccountId())
                .toAccountId(request.getToAccountId())
                .fromCustomerId(fromAccount.getCustomerId())
                .toCustomerId(toAccount.getCustomerId())
                .fromUserId(fromAccount.getUserId())
                .toUserId(toAccount.getUserId())
                .fromBranchId(fromAccount.getBranchId())
                .toBranchId(toAccount.getBranchId())
                .amount(request.getAmount())
                .transactionType(request.getTransactionType())
                .description(request.getDescription())
                .build();

        if (hardFailReason != null) {
            transaction.setStatus(TransactionStatus.FAILED);
            transaction.setFailureReason(hardFailReason);
        } else if (insufficientBalance) {
            transaction.setStatus(TransactionStatus.BOUNCED);
            transaction.setFailureReason(
                    "Insufficient balance. Available: " + fromAccount.getBalance()
                            + ", Required: " + request.getAmount());
            long priorBounces = transactionRepository.countBouncedByFromAccountId(request.getFromAccountId());
            transaction.setBounceCount((int) priorBounces + 1);
        } else {
            transaction.setStatus(TransactionStatus.SUCCESS);
            try {
                accountServiceClient.updateBalance(BalanceUpdateRequest.builder()
                        .accountId(request.getFromAccountId())
                        .amount(request.getAmount())
                        .type("DEBIT")
                        .reason("Transaction to account " + request.getToAccountId())
                        .build());
                accountServiceClient.updateBalance(BalanceUpdateRequest.builder()
                        .accountId(request.getToAccountId())
                        .amount(request.getAmount())
                        .type("CREDIT")
                        .reason("Transaction from account " + request.getFromAccountId())
                        .build());
            } catch (Exception e) {
                log.error("Failed to update account balances: {}", e.getMessage());
                transaction.setStatus(TransactionStatus.FAILED);
                transaction.setFailureReason("Balance update failed: " + e.getMessage());
            }
        }

        transaction = transactionRepository.save(transaction);

        publishTransactionEvent(transaction, fromAccount);
        notifyLoanServiceIfBounced(transaction);

        return toResponse(transaction);
    }

    @Override
    @Transactional
    public TransactionResponse performDeposit(DepositRequest request) {
        log.info("CSR deposit: account {} amount {}", request.getAccountId(), request.getAmount());

        AccountDto account = accountMapper.toAccountDto(
                accountServiceClient.getAccountById(request.getAccountId()).getData());

        Long accountId = account.getAccountId();
        Transaction transaction = Transaction.builder()
                .referenceNumber(generateReferenceNumber())
                .fromAccountId(accountId)
                .toAccountId(accountId)
                .fromCustomerId(account.getCustomerId())
                .toCustomerId(account.getCustomerId())
                .fromUserId(account.getUserId())
                .toUserId(account.getUserId())
                .fromBranchId(account.getBranchId())
                .toBranchId(account.getBranchId())
                .amount(request.getAmount())
                .transactionType(TransactionType.DEPOSIT)
                .description(request.getDescription() != null ? request.getDescription() : "Cash deposit")
                .build();

        if ("BLOCKED".equals(account.getAccountStatus()) || "CLOSED".equals(account.getAccountStatus())) {
            transaction.setStatus(TransactionStatus.FAILED);
            transaction.setFailureReason("Account is " + account.getAccountStatus() + " — cannot accept deposits");
        } else {
            try {
                accountServiceClient.updateBalance(BalanceUpdateRequest.builder()
                        .accountId(accountId)
                        .amount(request.getAmount())
                        .type("CREDIT")
                        .reason("Cash deposit")
                        .build());
                transaction.setStatus(TransactionStatus.SUCCESS);
            } catch (Exception e) {
                log.error("Deposit balance update failed: {}", e.getMessage());
                transaction.setStatus(TransactionStatus.FAILED);
                transaction.setFailureReason("Balance update failed: " + e.getMessage());
            }
        }

        transaction = transactionRepository.save(transaction);
        publishTransactionEvent(transaction, account);

        return toResponse(transaction);
    }

    /**
     * Post-write hook: when a debit lands as BOUNCED, signal the loan service so
     * it can refresh risk evaluations on any loans tied to this account.
     * Fire-and-forget — never blocks the transaction caller.
     */
    private void notifyLoanServiceIfBounced(Transaction transaction) {
        if (transaction.getStatus() != TransactionStatus.BOUNCED) {
            return;
        }
        try {
            loanServiceSignalClient.notifyRiskSignal(Map.of(
                    "accountId", transaction.getFromAccountId(),
                    "reason", "BOUNCE",
                    "occurredAt", transaction.getCreatedAt() != null
                            ? transaction.getCreatedAt().toString()
                            : LocalDateTime.now().toString()
            ));
        } catch (Exception e) {
            log.warn("Loan-service risk signal failed for accountId={} (will retry on next bounce): {}",
                    transaction.getFromAccountId(), e.getMessage());
        }
    }

    /** Notify both sender and receiver customers about the transaction outcome. */
    private void publishTransactionEvent(Transaction transaction, AccountDto fromAccount) {
        String eventType = switch (transaction.getStatus()) {
            case SUCCESS -> "TRANSACTION_SUCCESS";
            case BOUNCED -> "TRANSACTION_BOUNCED";
            case FAILED -> "TRANSACTION_FAILED";
        };

        Map<String, Object> data = Map.of(
                "referenceNumber", transaction.getReferenceNumber(),
                "amount", transaction.getAmount(),
                "fromAccountId", transaction.getFromAccountId(),
                "toAccountId", transaction.getToAccountId(),
                "type", transaction.getTransactionType().name()
        );

        if (transaction.getFromCustomerId() != null) {
            notificationEventProducer.publish(NotificationEvent.builder()
                    .eventType(eventType)
                    .customerId(transaction.getFromCustomerId())
                    .data(data)
                    .timestamp(LocalDateTime.now())
                    .build());
        }
        if (transaction.getToCustomerId() != null
                && !transaction.getToCustomerId().equals(transaction.getFromCustomerId())) {
            notificationEventProducer.publish(NotificationEvent.builder()
                    .eventType(eventType)
                    .customerId(transaction.getToCustomerId())
                    .data(data)
                    .timestamp(LocalDateTime.now())
                    .build());
        }
    }

    @Override
    public List<TransactionResponse> getBranchTransactionsByDateRange(Long branchId, LocalDateTime from, LocalDateTime to) {
        assertBranchAccess(branchId);
        return transactionRepository.findByBranchIdAndCreatedAtBetween(branchId, from, to)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getAllTransactionsByDateRange(LocalDateTime from, LocalDateTime to) {
        Long branchId = securityUtils.getCurrentBranchId();
        return transactionRepository.findByCreatedAtBetween(from, to).stream()
                .filter(t -> branchId == null
                        || branchId.equals(t.getFromBranchId())
                        || branchId.equals(t.getToBranchId()))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getBranchTransactions(Long branchId) {
        assertBranchAccess(branchId);
        return transactionRepository.findAllByBranchId(branchId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getBranchIncomingTransactions(Long branchId) {
        assertBranchAccess(branchId);
        return transactionRepository.findByToBranchId(branchId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getBranchOutgoingTransactions(Long branchId) {
        assertBranchAccess(branchId);
        return transactionRepository.findByFromBranchId(branchId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getAllTransactions() {
        // Branch-scope: staff with a branch in their JWT see only transactions
        // where their branch is sender or receiver. ADMIN / COMPLIANCE_OFFICER
        // usually have no branchId → see all.
        Long branchId = securityUtils.getCurrentBranchId();
        return transactionRepository.findAll().stream()
                .filter(t -> branchId == null
                        || branchId.equals(t.getFromBranchId())
                        || branchId.equals(t.getToBranchId()))
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getTransactionsByAccountId(Long accountId) {
        return transactionRepository.findAllByAccountId(accountId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyHistory() {
        Long userId = requireCurrentUserId();
        return transactionRepository.findAllByFromUserIdOrToUserId(userId, userId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyIncomingTransactions() {
        Long userId = requireCurrentUserId();
        return transactionRepository.findByToUserId(userId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyOutgoingTransactions() {
        Long userId = requireCurrentUserId();
        return transactionRepository.findByFromUserId(userId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyTransactionsByDateRange(LocalDateTime from, LocalDateTime to) {
        Long userId = requireCurrentUserId();
        return transactionRepository.findByUserIdAndCreatedAtBetween(userId, from, to)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyTransactionsByType(TransactionType type) {
        Long userId = requireCurrentUserId();
        return transactionRepository.findByUserIdAndTransactionType(userId, type)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyTransactionsByAccountId(Long accountId) {
        assertCustomerOwnsAccount(accountId);
        return transactionRepository.findAllByAccountId(accountId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyIncomingTransactionsByAccountId(Long accountId) {
        assertCustomerOwnsAccount(accountId);
        return transactionRepository.findByToAccountId(accountId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyOutgoingTransactionsByAccountId(Long accountId) {
        assertCustomerOwnsAccount(accountId);
        return transactionRepository.findByFromAccountId(accountId)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyTransactionsByAccountIdAndDateRange(
            Long accountId, LocalDateTime from, LocalDateTime to) {
        assertCustomerOwnsAccount(accountId);
        return transactionRepository.findByAccountIdAndCreatedAtBetween(accountId, from, to)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    public List<TransactionResponse> getMyTransactionsByAccountIdAndType(
            Long accountId, TransactionType type) {
        assertCustomerOwnsAccount(accountId);
        return transactionRepository.findByAccountIdAndType(accountId, type)
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

    private Long requireCurrentUserId() {
        Long userId = securityUtils.getCurrentUserId();
        if (userId == null) throw new AccountOwnershipException("No authenticated user found.");
        return userId;
    }

    /**
     * Verifies the currently logged-in CUSTOMER owns the given account.
     * Calls account-service's internal endpoint to fetch the account, then
     * compares the account's userId with the JWT userId.
     */
    private void assertCustomerOwnsAccount(Long accountId) {
        Long currentUserId = securityUtils.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccountOwnershipException("No authenticated user found.");
        }
        AccountDto account = accountMapper.toAccountDto(
                accountServiceClient.getAccountById(accountId).getData());
        if (account == null || account.getUserId() == null
                || !account.getUserId().equals(currentUserId)) {
            throw new AccountOwnershipException(
                    "You can only view transactions for your own accounts.");
        }
    }

    @Override
    public List<TransactionResponse> getTransactionsByReferenceNumber(String referenceNumber) {
        return transactionRepository.findByReferenceNumber(referenceNumber)
                .map(t -> List.of(toResponse(t)))
                .orElse(List.of());
    }

    private void validateTransfer(AccountDto fromAccount, AccountDto toAccount) {
        if (fromAccount.getCustomerId().equals(toAccount.getCustomerId())) {
            throw new InvalidTransactionException(
                    "TRANSFER must be between different customers. Use SELF_TRANSFER for same customer.");
        }
    }

    private void validateSelfTransfer(AccountDto fromAccount, AccountDto toAccount, TransactionRequest request) {
        if (!fromAccount.getCustomerId().equals(toAccount.getCustomerId())) {
            throw new InvalidTransactionException("SELF_TRANSFER must be between accounts of the same customer.");
        }
        if (request.getFromAccountId().equals(request.getToAccountId())) {
            throw new InvalidTransactionException("SELF_TRANSFER requires different source and destination accounts.");
        }
    }

    private void assertBranchAccess(Long requestedBranchId) {
        if (requestedBranchId == null) {
            throw new BranchNotFoundException("Branch id is required.");
        }
        // Best-effort existence check — if branch-service is unreachable or transiently
        // failing, don't block the request. The branchId already came through validated
        // authentication and we still enforce the access guard below.
        try {
            if (!branchServiceClient.branchExists(requestedBranchId)) {
                throw new BranchNotFoundException("Branch not found: " + requestedBranchId);
            }
        } catch (BranchNotFoundException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Branch existence check skipped for branchId={} (service unreachable: {})",
                    requestedBranchId, e.getMessage());
        }
        Long currentBranchId = securityUtils.getCurrentBranchId();
        if (currentBranchId != null && !requestedBranchId.equals(currentBranchId)) {
            throw new BranchAccessDeniedException(
                    "Access denied: you manage branch " + currentBranchId +
                    " and cannot access transactions of branch " + requestedBranchId);
        }
    }

    private String validateHardFailure(AccountDto fromAccount) {
        if ("BLOCKED".equals(fromAccount.getAccountStatus()) || "CLOSED".equals(fromAccount.getAccountStatus())) {
            return "Account is blocked and cannot send transactions";
        }
        return null;
    }

    private String generateReferenceNumber() {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyyMMddHHmmssSSS");
        String timestamp = LocalDateTime.now().format(formatter);
        int randomNumber = ThreadLocalRandom.current().nextInt(100000, 999999);
        return "TXN" + timestamp + randomNumber;
    }

    private TransactionResponse toResponse(Transaction t) {
        return TransactionResponse.builder()
                .id(t.getId())
                .referenceNumber(t.getReferenceNumber())
                .fromAccountId(t.getFromAccountId())
                .toAccountId(t.getToAccountId())
                .fromCustomerId(t.getFromCustomerId())
                .toCustomerId(t.getToCustomerId())
                .fromBranchId(t.getFromBranchId())
                .toBranchId(t.getToBranchId())
                .amount(t.getAmount())
                .transactionType(t.getTransactionType())
                .status(t.getStatus())
                .description(t.getDescription())
                .failureReason(t.getFailureReason())
                .bounceCount(t.getBounceCount())
                .createdAt(t.getCreatedAt())
                .build();
    }
}
