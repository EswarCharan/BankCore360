package com.cts.loanservice.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class SecurityUtils {

    public Long getCurrentUserId() {
        Map<String, Object> details = getDetails();
        if (details == null) return null;
        Object userId = details.get("userId");
        if (userId instanceof Integer) return ((Integer) userId).longValue();
        if (userId instanceof Long) return (Long) userId;
        return null;
    }

    public Long getCurrentBranchId() {
        Map<String, Object> details = getDetails();
        if (details == null) return null;
        Object branchId = details.get("branchId");
        if (branchId instanceof Integer) return ((Integer) branchId).longValue();
        if (branchId instanceof Long) return (Long) branchId;
        return null;
    }

    public String getCurrentUserType() {
        Map<String, Object> details = getDetails();
        return details != null ? (String) details.get("userType") : null;
    }

    public String getCurrentUserStatus() {
        Map<String, Object> details = getDetails();
        return details != null ? (String) details.get("status") : null;
    }

    public boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        return auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    public boolean isAuthenticated() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.isAuthenticated();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> getDetails() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof Map) {
            return (Map<String, Object>) auth.getDetails();
        }
        return null;
    }
}
