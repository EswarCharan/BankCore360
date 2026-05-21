package org.cts.bankcore360.account.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.BranchServiceClient;
import org.cts.bankcore360.account.client.CustomerServiceClient;
import org.cts.bankcore360.account.client.dto.BranchDto;
import org.cts.bankcore360.account.client.dto.CustomerDto;
import org.cts.bankcore360.account.client.dto.UserDto;
import org.cts.bankcore360.account.dto.AccountOpeningRequestResponse;
import org.cts.bankcore360.account.dto.AccountRequest;
import org.cts.bankcore360.account.dto.AccountResponse;
import org.cts.bankcore360.account.dto.FullfillRequestDto;
import org.cts.bankcore360.account.dto.RejectrequestDto;
import org.cts.bankcore360.account.entity.AccountOpeningRequest;
import org.cts.bankcore360.account.enums.AccountRequestStatus;
import org.cts.bankcore360.account.enums.AccountStatus;
import org.cts.bankcore360.account.enums.AccountType;
import org.cts.bankcore360.account.exception.BusinessException;
import org.cts.bankcore360.account.exception.ResourceNotFoundException;
import org.cts.bankcore360.account.repository.AccountOpeningRequestRepository;
import org.cts.bankcore360.account.repository.AccountRepository;
import org.cts.bankcore360.account.security.SecurityUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AccountOpeningService {

    private final AccountOpeningRequestRepository requestRepository;
    private final AccountRepository accountRepo;
    private final AccountService accountService;
    private final CustomerServiceClient customerServiceClient;
    private final BranchServiceClient branchServiceClient;
    private final SecurityUtils securityUtils;

    // ═══════════════════════════════════════════════════════════════
    // CUSTOMER: Submit a request
    // ═══════════════════════════════════════════════════════════════

    @Transactional
    public AccountOpeningRequestResponse submitRequest(AccountRequest dto) {
        UserDto currentUser = securityUtils.getCurrentUser();

        CustomerDto customer = customerServiceClient.getCustomerByUserId(currentUser.getId());

        AccountType accountType;
        try {
            accountType = AccountType.valueOf(dto.getAccountType().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid account type: " + dto.getAccountType());
        }


        //checks if there is any active account of the same customer or not.
        if (accountRepo.existsByCustomerIdAndAccountTypeAndStatusNot(customer.getCustomerId(), accountType, AccountStatus.CLOSED)) {
            throw new BusinessException("You already have an active " + accountType
                    + " account. Each customer can have only one SAVINGS and one CURRENT account.");
        }


        //Checks if there is any pending requests on same account.
        boolean hasPendingRequest = requestRepository
                .existsByCustomerIdAndAccountTypeAndRequestStatus(
                        customer.getCustomerId(), accountType, AccountRequestStatus.PENDING);
        if (hasPendingRequest) {
            throw new BusinessException("You already have a PENDING request for a " + accountType
                    + " account. Cancel it before submitting a new one.");
        }

        BranchDto branch = branchServiceClient.getBranchById(dto.getBranchId());
        if (!Boolean.TRUE.equals(branch.getIsActive())) {
            throw new BusinessException("Branch " + branch.getBranchCode()
                    + " is currently inactive. Please select an active branch.");
        }

        AccountOpeningRequest request = AccountOpeningRequest.builder()
                .customerId(customer.getCustomerId())
                .accountType(accountType)
                .branchId(dto.getBranchId())
                .initialDeposit(dto.getInitialDeposit() != null ? dto.getInitialDeposit() : 0.0)
                .monthlyIncome(dto.getMonthlyIncome())
                .requestStatus(AccountRequestStatus.PENDING)
                .build();

        AccountOpeningRequest saved = requestRepository.save(request);
        log.info("Request submitted — requestId={}, customerId={}, type={}, branch={}",
                saved.getId(), customer.getCustomerId(), accountType, branch.getBranchCode());

        return toResponse(saved, customer, branch, null);
    }

    // ═══════════════════════════════════════════════════════════════
    // CUSTOMER: View their own requests
    // ═══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public List<AccountOpeningRequestResponse> getMyRequests() {
        UserDto currentUser = securityUtils.getCurrentUser();
        CustomerDto customer = customerServiceClient.getCustomerByUserId(currentUser.getId());

        return requestRepository.findByCustomerId(customer.getCustomerId()).stream()
                .map(req -> {
                    BranchDto branch = branchServiceClient.getBranchById(req.getBranchId());
                    return toResponse(req, customer, branch, null);
                })
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════════
    // CUSTOMER: Cancel a pending request
    // ═══════════════════════════════════════════════════════════════

    @Transactional
    public AccountOpeningRequestResponse cancelRequest(Long requestId) {
        UserDto currentUser = securityUtils.getCurrentUser();
        CustomerDto customer = customerServiceClient.getCustomerByUserId(currentUser.getId());
        AccountOpeningRequest request = findById(requestId);

        if (!request.getCustomerId().equals(customer.getCustomerId())) {
            throw new BusinessException("Access denied. You can only cancel your own requests.");
        }
        if (request.getRequestStatus() != AccountRequestStatus.PENDING) {
            throw new BusinessException("Cannot cancel a request with status: "
                    + request.getRequestStatus() + ". Only PENDING requests can be cancelled.");
        }

        request.setRequestStatus(AccountRequestStatus.CANCELLED);
        requestRepository.save(request);
        log.info("Request {} cancelled by customerId={}", requestId, customer.getCustomerId());

        BranchDto branch = branchServiceClient.getBranchById(request.getBranchId());
        return toResponse(request, customer, branch, null);
    }

    // ═══════════════════════════════════════════════════════════════
    // CSR: View pending requests for their branch
    // ═══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public List<AccountOpeningRequestResponse> getPendingRequestsForBranch(Long branchId) {
        BranchDto branch = branchServiceClient.getBranchById(branchId);

        return requestRepository
                .findByBranchIdAndRequestStatus(branchId, AccountRequestStatus.PENDING)
                .stream()
                .map(req -> {
                    CustomerDto customer = customerServiceClient.getCustomerById(req.getCustomerId());
                    return toResponse(req, customer, branch, null);
                })
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AccountOpeningRequestResponse> getAllRequestsForBranch(Long branchId) {
        BranchDto branch = branchServiceClient.getBranchById(branchId);

        return requestRepository.findByBranchId(branchId).stream()
                .map(req -> {
                    CustomerDto customer = customerServiceClient.getCustomerById(req.getCustomerId());
                    return toResponse(req, customer, branch, null);
                })
                .collect(Collectors.toList());
    }

    // ═══════════════════════════════════════════════════════════════
    // CSR: Fulfil a request
    // ═══════════════════════════════════════════════════════════════

    @Transactional
    public AccountOpeningRequestResponse fulfilRequest(Long requestId, FullfillRequestDto dto) {
        AccountOpeningRequest request = findById(requestId);

        if (request.getRequestStatus() != AccountRequestStatus.PENDING) {
            throw new BusinessException("Cannot fulfil a request with status: "
                    + request.getRequestStatus() + ". Only PENDING requests can be fulfilled.");
        }

        String csrEmail = securityUtils.getCurrentUserEmail();
        log.info("CSR {} fulfilling request {} — type={}, customerId={}",
                csrEmail, requestId, request.getAccountType(), request.getCustomerId());

        AccountRequest accountRequest = new AccountRequest();
        accountRequest.setCustomerId(request.getCustomerId());
        accountRequest.setAccountType(request.getAccountType().name());
        accountRequest.setBranchId(request.getBranchId());
        accountRequest.setInitialDeposit(request.getInitialDeposit());
        accountRequest.setMonthlyIncome(request.getMonthlyIncome());

        AccountResponse openedAccount = accountService.openAccount(accountRequest);

        request.setRequestStatus(AccountRequestStatus.FULFILLED);
        request.setCreatedAccountId(openedAccount.getId());
        request.setActionedBy(csrEmail);
        request.setActionedAt(LocalDateTime.now());
        requestRepository.save(request);

        log.info("Request {} FULFILLED — accountId={}, accountNumber={}",
                requestId, openedAccount.getId(), openedAccount.getAccountNumber());

        CustomerDto customer = customerServiceClient.getCustomerById(request.getCustomerId());
        BranchDto branch = branchServiceClient.getBranchById(request.getBranchId());
        return toResponse(request, customer, branch, openedAccount.getAccountNumber());
    }

    // ═══════════════════════════════════════════════════════════════
    // CSR: Reject a request
    // ═══════════════════════════════════════════════════════════════

    @Transactional
    public AccountOpeningRequestResponse rejectRequest(Long requestId, RejectrequestDto dto) {
        AccountOpeningRequest request = findById(requestId);

        if (request.getRequestStatus() != AccountRequestStatus.PENDING) {
            throw new BusinessException("Cannot reject a request with status: "
                    + request.getRequestStatus() + ". Only PENDING requests can be rejected.");
        }

        String csrEmail = securityUtils.getCurrentUserEmail();
        request.setRequestStatus(AccountRequestStatus.REJECTED);
        request.setRejectionReason(dto.getRejectionReason());
        request.setActionedBy(csrEmail);
        request.setActionedAt(LocalDateTime.now());
        requestRepository.save(request);

        log.info("Request {} REJECTED by {} — reason: {}", requestId, csrEmail, dto.getRejectionReason());

        CustomerDto customer = customerServiceClient.getCustomerById(request.getCustomerId());
        BranchDto branch = branchServiceClient.getBranchById(request.getBranchId());
        return toResponse(request, customer, branch, null);
    }

    // ── Private Helpers ─────────────────────────────────────────────

    private AccountOpeningRequest findById(Long requestId) {
        return requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("AccountOpeningRequest", "id", requestId));
    }

    private AccountOpeningRequestResponse toResponse(
            AccountOpeningRequest req,
            CustomerDto customer,
            BranchDto branch,
            String createdAccountNumber) {

        return AccountOpeningRequestResponse.builder()
                .id(req.getId())
                .customerId(req.getCustomerId())
                .customerName(customer != null ? customer.getFullName() : "Unknown")
                .accountType(req.getAccountType().name())
                .branchId(req.getBranchId())
                .branchName(branch != null ? branch.getBranchName() : "Unknown")
                .initialDeposit(req.getInitialDeposit())
                .monthlyIncome(req.getMonthlyIncome())
                .requestStatus(req.getRequestStatus().name())
                .createdAccountId(req.getCreatedAccountId())
                .createdAccountNumber(createdAccountNumber)
                .actionedBy(req.getActionedBy())
                .rejectionReason(req.getRejectionReason())
                .actionedAt(req.getActionedAt())
                .createdAt(req.getCreatedAt())
                .build();
    }
}
