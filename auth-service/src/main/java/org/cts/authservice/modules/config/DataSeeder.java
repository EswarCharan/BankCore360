package org.cts.authservice.modules.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.branch.entity.Branch;
import org.cts.authservice.modules.branch.repository.BranchRepository;
import org.cts.authservice.modules.user.entity.User;
import org.cts.authservice.modules.user.enums.UserRole;
import org.cts.authservice.modules.user.enums.UserStatus;
import org.cts.authservice.modules.user.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

/**
 * DataSeeder component for initializing default branches and admin user.
 * Runs automatically on application startup.
 *
 * Seeds:
 *   - 3 bank branches (Mumbai, Delhi, Bengaluru)
 *   - 1 admin user (admin@bankcore360.com)
 *
 * Seeding only occurs if data doesn't already exist (idempotent).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final BranchRepository branchRepository;
    private final PasswordEncoder passwordEncoder;

    /**
     * Entry point for data seeding on application startup.
     *
     * @param args command-line arguments (unused)
     */
    @Override
    public void run(String... args) throws Exception {
        log.info("DataSeeder: Starting data seeding process...");
        seedBranches();
        seedAdminUser();
        log.info("DataSeeder: Data seeding process completed.");
    }

    // ── Branch Seeding ──────────────────────────────────────────────

    /**
     * Seeds default bank branches.
     * Skips if branches already exist in the database.
     */
    private void seedBranches() {
        if (branchRepository.count() > 0) {
            log.info("DataSeeder: Branches already exist — skipping branch seeding.");
            return;
        }

        log.info("DataSeeder: Seeding branches...");

        Branch[] branches = {
                Branch.builder()
                        .code("BR-MUM-001")
                        .name("BankCore360 Mumbai Main Branch")
                        .city("Mumbai")
                        .state("Maharashtra")
                        .postalCode("400021")
                        .phone("9876543210")
                        .email("mumbai@bankcore360.com")
                        .isActive(true)
                        .build(),

                Branch.builder()
                        .code("BR-DEL-001")
                        .name("BankCore360 Delhi Branch")
                        .city("New Delhi")
                        .state("Delhi")
                        .postalCode("110001")
                        .phone("9876543211")
                        .email("delhi@bankcore360.com")
                        .isActive(true)
                        .build(),

                Branch.builder()
                        .code("BR-BLR-001")
                        .name("BankCore360 Bengaluru Branch")
                        .city("Bengaluru")
                        .state("Karnataka")
                        .postalCode("560001")
                        .phone("9876543212")
                        .email("bengaluru@bankcore360.com")
                        .isActive(true)
                        .build()
        };

        for (Branch b : branches) {
            branchRepository.save(b);
            log.info("DataSeeder: Branch seeded — {} ({})", b.getName(), b.getCode());
        }

        log.info("DataSeeder: {} branches seeded successfully.", branches.length);
    }

    // ── Admin User Seeding ──────────────────────────────────────────

    /**
     * Seeds a default admin user.
     * Skips if admin user already exists in the database.
     */
    private void seedAdminUser() {
        String adminEmail = "admin@bankcore360.com";

        if (userRepository.existsByEmail(adminEmail)) {
            log.info("DataSeeder: Admin user already exists — skipping.");
            return;
        }

        log.info("DataSeeder: Creating admin user...");

        User admin = User.builder()
                .email(adminEmail)
                .password(passwordEncoder.encode("Admin@12345"))
                .role(UserRole.ADMIN)
                .status(UserStatus.ACTIVE)
                .branch(null)  // ADMIN role is system-wide, not branch-specific
                .build();

        // Set audit fields
        admin.setCreatedAt(LocalDateTime.now());
        admin.setUpdatedAt(LocalDateTime.now());
        admin.setIsDeleted(false);

        userRepository.save(admin);

        log.info("DataSeeder: Admin user created successfully.");
        log.info("DataSeeder: ========================================");
        log.info("DataSeeder: Email:    {}", adminEmail);
        log.info("DataSeeder: Password: Admin@12345");
        log.info("DataSeeder: (⚠️  Change this password after first login!)");
        log.info("DataSeeder: ========================================");
    }
}

