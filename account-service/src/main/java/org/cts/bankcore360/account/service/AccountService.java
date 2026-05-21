package org.cts.bankcore360.account.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.BranchServiceClient;
import org.cts.bankcore360.account.client.CustomerServiceClient;
import org.cts.bankcore360.account.client.dto.BranchDto;
import org.cts.bankcore360.account.client.dto.CustomerDto;
import org.cts.bankcore360.account.client.dto.UserDto;
import org.cts.bankcore360.account.config.NotificationEvent;
import org.cts.bankcore360.account.config.NotificationEventProducer;
import org.cts.bankcore360.account.dto.AccountLoanProfileDto;
import org.cts.bankcore360.account.dto.AccountLookupResponse;
import org.cts.bankcore360.account.dto.AccountRequest;
import org.cts.bankcore360.account.dto.AccountResponse;
import org.cts.bankcore360.account.dto.BalanceUpdateRequest;
import org.cts.bankcore360.account.dto.BalanceUpdateResponse;
import org.cts.bankcore360.account.entity.Account;
import org.cts.bankcore360.account.enums.AccountStatus;
import org.cts.bankcore360.account.enums.AccountType;
import org.cts.bankcore360.account.exception.BusinessException;
import org.cts.bankcore360.account.exception.KycNotApprovedException;
import org.cts.bankcore360.account.exception.ResourceNotFoundException;
import org.cts.bankcore360.account.repository.AccountRepository;
import org.cts.bankcore360.account.security.SecurityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Account Service — microservice edition.
 *
 * Key difference from monolith:
 *   MONOLITH: CustomerRepository.findById(), BranchRepository.findById()  (direct DB)
 *   MICROSERVICE: CustomerServiceClient.getCustomerById(), BranchServiceClient.getBranchById()  (HTTP)
 *
 * Inter-service calls performed:
 *   openAccount()          → CustomerService (KYC check), BranchService (active check)
 *   buildResponseWithDetails() → CustomerService (name), BranchService (name)
 *   getLoggedInCustomerId()    → CustomerService (resolve userId → customerId)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final CustomerServiceClient customerServiceClient;
    private final BranchServiceClient branchServiceClient;
    private final SecurityUtils securityUtils;
    private final NotificationEventProducer notificationEventProducer;

    @Transactional
    public AccountResponse openAccount(AccountRequest request) {
        UserDto currentUser = securityUtils.getCurrentUser();

        // Branch isolation: CSR can only open accounts in their own branch
        Long userBranchId = currentUser.getBranchId();
        if (userBranchId != null && !userBranchId.equals(request.getBranchId())) {
            throw new BusinessException("Staff from branch " + userBranchId
                    + " is not allowed to open accounts at branch " + request.getBranchId());
        }

        log.info("Opening account — customerId={}, type={}", request.getCustomerId(), request.getAccountType());

        // ── INTER-SERVICE CALL 1: Validate customer KYC via Customer Service ──
        CustomerDto customer = customerServiceClient.getCustomerById(request.getCustomerId());
        if (!customer.isKycApproved()) {
            throw new KycNotApprovedException();
        }

        AccountType accountType;
        try {
            accountType = AccountType.valueOf(request.getAccountType().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid account type: " + request.getAccountType());
        }

        if (accountRepository.existsByCustomerIdAndAccountTypeAndStatusNot(request.getCustomerId(), accountType, AccountStatus.CLOSED)) {
            throw new BusinessException("Customer already has an active " + accountType + " account");
        }

        // ── INTER-SERVICE CALL 2: Validate branch is active via Branch Service ──
        BranchDto branch = branchServiceClient.getBranchById(request.getBranchId());
        if (!Boolean.TRUE.equals(branch.getIsActive())) {
            throw new BusinessException("Branch is inactive: " + branch.getBranchCode());
        }

        String accountNumber = generateAccountNumber();
        String openedBy = SecurityContextHolder.getContext().getAuthentication().getName();

        Account account = Account.builder()
                .accountNumber(accountNumber)
                .accountType(accountType)
                .balance(request.getInitialDeposit() != null ? request.getInitialDeposit() : 0.0)
                .status(AccountStatus.ACTIVE)
                .customerId(request.getCustomerId())
                .userId(customer.getUserId())
                .branchId(request.getBranchId())
                .openedDate(LocalDateTime.now())
                .openedBy(openedBy)
                .monthlyIncome(request.getMonthlyIncome())
                .build();

        Account saved = accountRepository.save(account);
        log.info("Account opened: accountNumber={}, customerId={}", saved.getAccountNumber(), saved.getCustomerId());

        notificationEventProducer.publish(NotificationEvent.builder()
                .eventType("ACCOUNT_CREATED")
                .customerId(saved.getCustomerId())
                .data(java.util.Map.of(
                        "accountNumber", saved.getAccountNumber(),
                        "accountType", saved.getAccountType().name(),
                        "balance", saved.getBalance() != null ? saved.getBalance() : 0.0))
                .timestamp(LocalDateTime.now())
                .build());

        return mapToResponse(saved, customer.getFullName(), branch.getBranchName());
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountById(Long accountId) {
        Account account = findById(accountId);
        UserDto currentUser = securityUtils.getCurrentUser();

        Long userBranchId = currentUser.getBranchId();
        if (securityUtils.isCurrentUserStaff() && userBranchId != null
                && !userBranchId.equals(account.getBranchId())) {
            throw new BusinessException("Staff from branch " + userBranchId
                    + " cannot access accounts from branch " + account.getBranchId());
        }

        if (securityUtils.isCurrentUserCustomer()) {
            Long loggedInCustomerId = getLoggedInCustomerId();
            if (!account.getCustomerId().equals(loggedInCustomerId)) {
                throw new ResourceNotFoundException("Account", "id", accountId);
            }
        }
        return buildResponseWithDetails(account);
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountByNumber(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "accountNumber", accountNumber));

        if (securityUtils.isCurrentUserCustomer()) {
            Long loggedInCustomerId = getLoggedInCustomerId();
            if (!account.getCustomerId().equals(loggedInCustomerId)) {
                throw new ResourceNotFoundException("Account", "accountNumber", accountNumber);
            }
        }
        return buildResponseWithDetails(account);
    }

    @Transactional(readOnly = true)
    public AccountLookupResponse lookupByAccountNumber(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "accountNumber", accountNumber));
        return AccountLookupResponse.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .accountType(account.getAccountType().name())
                .status(account.getStatus().name())
                .build();
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAccountsByCustomer(Long customerId) {
        if (securityUtils.isCurrentUserCustomer()) {
            Long loggedInCustomerId = getLoggedInCustomerId();
            if (!customerId.equals(loggedInCustomerId)) {
                throw new BusinessException("Access Denied. You can only view your own accounts.");
            }
        }
        return accountRepository.findByCustomerId(customerId).stream()
                .map(this::buildResponseWithDetails)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AccountResponse> getAllAccounts() {
        Set<Long> deletedCustomerIds = new java.util.HashSet<>(customerServiceClient.getDeletedCustomerIds());
        Long branchId = securityUtils.getCurrentBranchId();
        return accountRepository.findAll().stream()
                .filter(account -> !deletedCustomerIds.contains(account.getCustomerId()))
                // Branch-scope: staff with a branch in their JWT only see accounts of their branch.
                // ADMIN / COMPLIANCE_OFFICER typically have no branchId → see all.
                .filter(account -> branchId == null || branchId.equals(account.getBranchId()))
                .map(this::buildResponseWithDetails)
                .collect(Collectors.toList());
    }

    public List<AccountResponse> getMyAccounts() {
        Long loggedInCustomerId = getLoggedInCustomerId();
        log.info("Customer {} fetching their own accounts", loggedInCustomerId);
        return accountRepository.findByCustomerId(loggedInCustomerId).stream()
                .map(this::buildResponseWithDetails)
                .collect(Collectors.toList());
    }

    @Transactional
    public AccountResponse updateAccountStatus(Long accountId, String status) {
        Account account = findById(accountId);

        AccountStatus newStatus;
        try {
            newStatus = AccountStatus.valueOf(status.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid account status: " + status);
        }

        if (account.getStatus() == AccountStatus.CLOSED) {
            throw new BusinessException("Closed accounts can't be accessed.");
        }

        account.setStatus(newStatus);
        accountRepository.save(account);
        log.info("Account {} status updated to {}", accountId, newStatus);
        return buildResponseWithDetails(account);
    }

    @Transactional
    public BalanceUpdateResponse updateBalance(BalanceUpdateRequest request) {
        Account account = findById(request.getAccountId());

        if (account.getStatus() != AccountStatus.ACTIVE) {
            return BalanceUpdateResponse.builder()
                    .accountId(account.getId())
                    .success(false)
                    .message("Cannot update balance — account is " + account.getStatus())
                    .build();
        }

        BigDecimal previous = BigDecimal.valueOf(account.getBalance());
        BigDecimal amount   = request.getAmount();
        BigDecimal updated;

        if ("DEBIT".equalsIgnoreCase(request.getType())) {
            if (previous.compareTo(amount) < 0) {
                return BalanceUpdateResponse.builder()
                        .accountId(account.getId())
                        .previousBalance(previous)
                        .transactionAmount(amount)
                        .type(request.getType().toUpperCase())
                        .success(false)
                        .message("Insufficient balance. Available: " + previous)
                        .build();
            }
            updated = previous.subtract(amount);
        } else if ("CREDIT".equalsIgnoreCase(request.getType())) {
            updated = previous.add(amount);
        } else {
            throw new BusinessException("Invalid transaction type: " + request.getType() + ". Expected DEBIT or CREDIT.");
        }

        account.setBalance(updated.doubleValue());
        accountRepository.save(account);

        log.info("Balance updated — accountId={}, type={}, previous={}, new={}, reason={}",
                account.getId(), request.getType(), previous, updated, request.getReason());

        return BalanceUpdateResponse.builder()
                .accountId(account.getId())
                .previousBalance(previous)
                .newBalance(updated)
                .transactionAmount(amount)
                .type(request.getType().toUpperCase())
                .message("Balance updated successfully")
                .success(true)
                .build();
    }

    public Account findById(Long accountId) {
        return accountRepository.findById(accountId)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "id", accountId));
    }

    /**
     * Internal lookup for service-to-service calls (e.g. transaction-service
     * reading both source and destination accounts during a TRANSFER).
     * Skips the customer-ownership check used by getAccountById.
     */
    @Transactional(readOnly = true)
    public AccountResponse getAccountByIdInternal(Long accountId) {
        Account account = findById(accountId);
        return buildResponseWithDetails(account);
    }

    /**
     * Loan-profile projection consumed by loan-service to evaluate eligibility.
     * Internal-only — must NOT be exposed to customers.
     *
     * Salary signals (monthlySalaryCredit, salaryCreditConsistencyMonths) are
     * populated by a downstream salary-credit detector; until that job runs
     * they remain null. Loan service treats null-on-SALARY as "data not yet
     * ready" and falls back to transaction-service metrics.
     */
    @Transactional(readOnly = true)
    public AccountLoanProfileDto getLoanProfile(Long accountId) {
        Account account = findById(accountId);

        int ageMonths = account.getOpenedDate() != null
                ? (int) ChronoUnit.MONTHS.between(account.getOpenedDate().toLocalDate(), LocalDateTime.now().toLocalDate())
                : 0;

        // avgMonthlyBalance: cheap server-side approximation from current balance.
        // Replace with a rolling balance-snapshot job when available.
        BigDecimal avgBalance = account.getBalance() != null
                ? BigDecimal.valueOf(account.getBalance()).setScale(2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return AccountLoanProfileDto.builder()
                .accountId(account.getId())
                .customerId(account.getCustomerId())
                .accountType(account.getAccountType() != null ? account.getAccountType().name() : null)
                .accountAgeMonths(ageMonths)
                .avgMonthlyBalance(avgBalance)
                .overdraftEnabled(Boolean.TRUE.equals(account.getOverdraftEnabled()))
                .monthlySalaryCredit(account.getMonthlyIncome())
                .salaryCreditConsistencyMonths(null)
                .lowBalanceDays(null)
                .snapshotAsOf(Instant.now())
                .build();
    }

    public void saveAccount(Account account) {
        accountRepository.save(account);
    }

    // ── Private Helpers ─────────────────────────────────────────────

    private String generateAccountNumber() {
        String accountNumber;
        do {
            accountNumber = String.valueOf(100000000000L + Math.abs(new Random().nextLong() % 900000000000L));
        } while (accountRepository.existsByAccountNumber(accountNumber));
        return accountNumber;
    }

    private AccountResponse buildResponseWithDetails(Account account) {
        // ── INTER-SERVICE CALL: Fetch customer name from Customer Service ──
        String customerName = customerServiceClient.getCustomerById(account.getCustomerId()).getFullName();

        // ── INTER-SERVICE CALL: Fetch branch name from Branch Service ──
        String branchName = branchServiceClient.getBranchById(account.getBranchId()).getBranchName();

        return mapToResponse(account, customerName, branchName);
    }

    private Long getLoggedInCustomerId() {
        UserDto currentUser = securityUtils.getCurrentUser();
        // ── INTER-SERVICE CALL: Resolve userId → customerId via Customer Service ──
        CustomerDto customer = customerServiceClient.getCustomerByUserId(currentUser.getId());
        return customer.getCustomerId();
    }

    private AccountResponse mapToResponse(Account account, String customerName, String branchName) {
        return AccountResponse.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .accountType(account.getAccountType().name())
                .balance(account.getBalance())
                .status(account.getStatus().name())
                .customerId(account.getCustomerId())
                .userId(account.getUserId())
                .customerName(customerName)
                .branchId(account.getBranchId())
                .branchName(branchName)
                .openedDate(account.getOpenedDate())
                .openedBy(account.getOpenedBy())
                .monthlyIncome(account.getMonthlyIncome())
                .build();
    }
}
