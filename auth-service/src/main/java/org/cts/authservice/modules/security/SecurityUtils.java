package org.cts.authservice.modules.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * ✅ STATELESS Security Context Utilities
 *
 * Responsibilities:
 *   - Read data from SecurityContext (populated by JwtAuthenticationFilter)
 *   - Extract information from JWT claims
 *   - NO database access
 *   - Available in all request layers (controller, service)
 *
 * All methods read from the Authentication object stored by JWT filter.
 * No DB lookups, no service calls — pure context extraction.
 */
@Slf4j
@Component
public class SecurityUtils {


    @Deprecated(forRemoval = true)
    public String getCurrentUserEmail() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                return auth.getName();
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current user email: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Gets the user ID from JWT claims.
     * This is extracted from SecurityContext → Authentication.getDetails()
     *
     * @return userId, or null if not authenticated
     */
    public Long getCurrentUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                Object userId = details.get("userId");
                if (userId instanceof Long) {
                    return (Long) userId;
                }
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current user ID: {}", e.getMessage());
            return null;
        }
    }

    /**
     * Gets the branch ID from JWT claims.
     * Null for system-wide roles like ADMIN.
     *
     * return branchId, or null if not present or not authenticated
     */
    public Long getCurrentBranchId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                Object branchId = details.get("branchId");
                if (branchId instanceof Long) {
                    return (Long) branchId;
                }
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current branch ID: {}", e.getMessage());
            return null;
        }
    }


    public String getCurrentUserStatus() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                return (String) details.get("status");
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current user status: {}", e.getMessage());
            return null;
        }
    }

    public String getCurrentUserType() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                return (String) details.get("userType");
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current user type: {}", e.getMessage());
            return null;
        }
    }
// checks whether the current is customwer or not.
    public boolean isCurrentUserCustomer() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            return auth != null && auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"));
        } catch (Exception e) {
            log.warn("Failed to check if user is customer: {}", e.getMessage());
            return false;
        }
    }
// checks whether the current user is staff or not
    public boolean isCurrentUserStaff() {
        return !isCurrentUserCustomer();
    }


    public boolean hasRole(String role) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null) return false;
            return auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
        } catch (Exception e) {
            log.warn("Failed to check role: {}", e.getMessage());
            return false;
        }
    }

    // checks ifd user is authenticated or not
    public boolean isAuthenticated() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            return auth != null && auth.isAuthenticated();
        } catch (Exception e) {
            return false;
        }
    }
}
