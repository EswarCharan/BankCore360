package com.cts.loanservice.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.annotation.RequestScope;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@RequestScope
public class RequestContext {

    public String getUserId() {
        Map<String, Object> details = getDetails();
        if (details == null) return null;
        Object userId = details.get("userId");
        return userId != null ? userId.toString() : null;
    }

    public String getBranchId() {
        Map<String, Object> details = getDetails();
        if (details == null) return null;
        Object branchId = details.get("branchId");
        return branchId != null ? branchId.toString() : null;
    }

    public List<String> getRoles() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return List.of();
        return auth.getAuthorities().stream()
                .map(a -> a.getAuthority().replace("ROLE_", ""))
                .collect(Collectors.toList());
    }

    public boolean hasRole(String role) {
        return getRoles().contains(role);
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
