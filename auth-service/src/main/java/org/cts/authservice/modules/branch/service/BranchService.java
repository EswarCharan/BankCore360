package org.cts.authservice.modules.branch.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.exception.BusinessException;
import org.cts.authservice.modules.exception.DuplicateResourceException;
import org.cts.authservice.modules.exception.ResourceNotFoundException;
import org.cts.authservice.modules.branch.dto.BranchRequest;
import org.cts.authservice.modules.branch.dto.BranchResponse;
import org.cts.authservice.modules.branch.entity.Branch;
import org.cts.authservice.modules.branch.repository.BranchRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Service class for branch management operations.
 * Handles creation, retrieval, and updating of bank branches.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class BranchService {

    private final BranchRepository branchRepository;

    /**
     * Creates a new branch.
     *
     * @param request branch creation request
     * @return BranchResponse of the created branch
     * @throws DuplicateResourceException if branch code already exists
     */
    @Transactional
    public BranchResponse createBranch(BranchRequest request) {
        log.info("Creating branch: {}", request.getCode());

        if (branchRepository.existsByCode(request.getCode())) {
            throw new DuplicateResourceException(
                    "Branch already exists with code: " + request.getCode());
        }

        Branch branch = Branch.builder()
                .code(request.getCode())
                .name(request.getName())
                .city(request.getCity())
                .state(request.getState())
                .postalCode(request.getPostalCode())
                .phone(request.getPhone())
                .email(request.getEmail())
                .isActive(true)
                .build();

        Branch saved = branchRepository.save(branch);
        log.info("Branch created: id={}, code={}", saved.getId(), saved.getCode());
        return mapToResponse(saved);
    }

    /**
     * Retrieves all branches.
     *
     * @return list of all branches
     */
    @Transactional(readOnly = true)
    public List<BranchResponse> getAllBranches() {
        log.debug("Fetching all branches");
        return branchRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Retrieves only active branches.
     *
     * @return list of active branches
     */
    @Transactional(readOnly = true)
    public List<BranchResponse> getActiveBranches() {
        log.debug("Fetching active branches");
        return branchRepository.findByIsActiveTrue().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    /**
     * Retrieves a branch by ID.
     *
     * @param id branch ID
     * @return BranchResponse of the found branch
     * @throws ResourceNotFoundException if branch not found
     */
    @Transactional(readOnly = true)
    public BranchResponse getBranchById(Long id) {
        log.debug("Fetching branch with id: {}", id);
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch", "id", id));
        return mapToResponse(branch);
    }

    /** Lightweight existence check used by inter-service callers. */
    @Transactional(readOnly = true)
    public boolean branchExists(Long id) {
        return branchRepository.existsById(id);
    }

    /**
     * Updates an existing branch.
     *
     * @param id      branch ID
     * @param request updated branch details
     * @return BranchResponse of the updated branch
     * @throws ResourceNotFoundException if branch not found
     */
    @Transactional
    public BranchResponse updateBranch(Long id, BranchRequest request) {
        log.info("Updating branch: id={}", id);
        
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch", "id", id));

        branch.setName(request.getName());
        branch.setCity(request.getCity());
        branch.setState(request.getState());
        branch.setPostalCode(request.getPostalCode());
        branch.setPhone(request.getPhone());
        branch.setEmail(request.getEmail());

        Branch saved = branchRepository.save(branch);
        log.info("Branch updated: id={}", id);
        return mapToResponse(saved);
    }

    /**
     * Deactivates a branch (soft delete via isActive flag).
     *
     * @param id branch ID
     * @throws ResourceNotFoundException if branch not found
     * @throws BusinessException if branch is already inactive
     */
    @Transactional
    public void deactivateBranch(Long id) {
        log.info("Deactivating branch: id={}", id);
        
        Branch branch = branchRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Branch", "id", id));

        if (!branch.getIsActive()) {
            throw new BusinessException("Branch is already inactive.");
        }

        branch.setIsActive(false);
        branchRepository.save(branch);
        log.info("Branch deactivated: id={}", id);
    }

    /**
     * Maps a Branch entity to BranchResponse DTO.
     *
     * @param branch the branch entity
     * @return BranchResponse
     */
    private BranchResponse mapToResponse(Branch branch) {
        return BranchResponse.builder()
                .id(branch.getId())
                .code(branch.getCode())
                .name(branch.getName())
                .city(branch.getCity())
                .state(branch.getState())
                .postalCode(branch.getPostalCode())
                .phone(branch.getPhone())
                .email(branch.getEmail())
                .isActive(branch.getIsActive())
                .build();
    }
}

