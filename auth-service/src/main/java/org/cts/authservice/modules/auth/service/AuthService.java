package org.cts.authservice.modules.auth.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.auth.dto.UserResponseDto;
import org.cts.authservice.modules.exception.BusinessException;
import org.cts.authservice.modules.exception.DuplicateResourceException;
import org.cts.authservice.modules.exception.ResourceNotFoundException;
import org.cts.authservice.modules.auth.dto.LoginRequest;
import org.cts.authservice.modules.auth.dto.LoginResponse;
import org.cts.authservice.modules.auth.dto.RegisterRequest;
import org.cts.authservice.modules.branch.entity.Branch;
import org.cts.authservice.modules.user.entity.User;
import org.cts.authservice.modules.user.enums.UserRole;
import org.cts.authservice.modules.user.enums.UserStatus;
import org.cts.authservice.modules.branch.repository.BranchRepository;
import org.cts.authservice.modules.user.repository.UserRepository;
import org.cts.authservice.modules.security.JwtUtils;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

/**
 * Service handling user registration and JWT-based login.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final BranchRepository branchRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtils jwtUtils;

    // ── Login ───────────────────────────────────────────────────────

    /**
     * Authenticates user credentials and returns a JWT token with custom claims.
     *
     * JWT Token includes:
     *   - sub: email
     *   - userId: Long
     *   - roles: ["ROLE_ADMIN"] or similar
     *   - branchId: Long (if applicable)
     *   - userType: "STAFF" or "CUSTOMER"
     *   - status: "ACTIVE", "INACTIVE", "SUSPENDED"
     *   - iat, exp: timestamps
     *
     * @param request login credentials
     * @return LoginResponse containing the token and user metadata
     */
    public LoginResponse login(LoginRequest request) {
        log.info("Login attempt for email: {}", request.getEmail());

        // Authenticate credentials
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(), request.getPassword()));

        // Fetch user entity to extract all claims
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User", "email", request.getEmail()));

        // Generate token with all custom claims
        String token = jwtUtils.generateTokenWithClaims(
                user.getEmail(),
                user.getId(),
                java.util.List.of(user.getRole().name()),
                user.getBranch() != null ? user.getBranch().getId() : null,
                user.getRole() == UserRole.CUSTOMER ? "CUSTOMER" : "STAFF",
                user.getStatus().name()
        );

        log.info("Login successful for user [email={}, id={}, role={}, status={}]",
                user.getEmail(), user.getId(), user.getRole(), user.getStatus());

        return LoginResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .email(user.getEmail())
                .role(user.getRole().name())
                .userId(user.getId())
                .build();
    }

    // ── Staff Registration ──────────────────────────────────────────

    /**
     * Registers a new bank staff user (CSR, Loan Manager, Branch Manager, etc.).
     * Cannot be used to self-register with ADMIN or CUSTOMER role.
     *
     * @param request registration details
     * @return created User entity
     */
    @Transactional
    public User registerStaff(RegisterRequest request) {
        log.info("Registering staff user with email: {}", request.getEmail());

        // Guard: prevent duplicate email
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException(
                    "A user already exists with email: " + request.getEmail());
        }

        // Guard: ADMIN and CUSTOMER roles cannot be self-registered via this endpoint
        UserRole role;
        try {
            role = UserRole.valueOf(request.getRole().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BusinessException("Invalid role: " + request.getRole());
        }

        if (role == UserRole.ADMIN || role == UserRole.CUSTOMER) {
            throw new BusinessException(
                    "ADMIN and CUSTOMER roles cannot be registered via this endpoint.");
        }

        // Branch-bound roles MUST be assigned to a branch — they only see that branch's data.
        boolean branchBound =
                   role == UserRole.CSR
                || role == UserRole.BRANCH_MANAGER
                || role == UserRole.LOAN_MANAGER
                || role == UserRole.COMPLIANCE_OFFICER;

        if (branchBound && request.getBranchId() == null) {
            throw new BusinessException(
                    role.name() + " must be assigned to a branch. Please select a branch.");
        }

        // Resolve branch for branch-specific roles
        Branch branch = null;
        if (request.getBranchId() != null) {
            branch = branchRepository.findById(request.getBranchId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Branch", "id", request.getBranchId()));
        }

        User user = User.builder()
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .branch(branch)
                .status(UserStatus.ACTIVE)
                .build();

        User saved = userRepository.save(user);
        log.info("Staff user created: id={}, email={}, role={}", saved.getId(), saved.getEmail(), saved.getRole());
        return saved;
    }

    // ── Customer Registration (Internal API) ─────────────────────────

    /**
     * Creates a customer user account (internal API).
     * Used by customer-service during customer registration.
     *
     * @param payload Map containing email, password, fullName, phoneNumber
     * @return UserResponseDto with user details
     */
    @Transactional
    public UserResponseDto createCustomerUser(Map<String, Object> payload) {
        String email = (String) payload.get("email");
        String password = (String) payload.get("password");

        log.info("Creating customer user with email: {}", email);

        // Guard: prevent duplicate email
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException(
                    "A user already exists with email: " + email);
        }

        // Create CUSTOMER user (no branch required for customers)
        User user = User.builder()
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(UserRole.CUSTOMER)
                .branch(null)  // Customers don't have a branch
                .status(UserStatus.ACTIVE)
                .build();

        User saved = userRepository.save(user);
        log.info("Customer user created: id={}, email={}", saved.getId(), saved.getEmail());

        return UserResponseDto.builder()
                .id(saved.getId())
                .email(saved.getEmail())
                .role(saved.getRole().name())
                .branchId(null)  // branchId is null for customers
                .build();
    }
}
