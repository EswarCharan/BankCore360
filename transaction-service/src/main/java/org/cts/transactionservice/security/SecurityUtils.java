package org.cts.transactionservice.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Map;

@Slf4j
@Component
public class SecurityUtils {

    public Long getCurrentUserId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                Object userId = details.get("userId");
                if (userId instanceof Long) return (Long) userId;
                if (userId instanceof Integer) return ((Integer) userId).longValue();
                if (userId instanceof Number) return ((Number) userId).longValue();
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current user ID: {}", e.getMessage());
            return null;
        }
    }

    public Long getCurrentBranchId() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof Map) {
                Map<?, ?> details = (Map<?, ?>) auth.getDetails();
                Object branchId = details.get("branchId");
                if (branchId instanceof Long) return (Long) branchId;
                if (branchId instanceof Integer) return ((Integer) branchId).longValue();
                if (branchId instanceof Number) return ((Number) branchId).longValue();
            }
            return null;
        } catch (Exception e) {
            log.warn("Failed to get current branch ID: {}", e.getMessage());
            return null;
        }
    }

    public boolean hasRole(String role) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth == null) return false;
            return auth.getAuthorities().stream()
                    .anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
        } catch (Exception e) {
            return false;
        }
    }

    public boolean isAuthenticated() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            return auth != null && auth.isAuthenticated();
        } catch (Exception e) {
            return false;
        }
    }
}
