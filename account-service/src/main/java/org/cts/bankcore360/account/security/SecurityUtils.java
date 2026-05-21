package org.cts.bankcore360.account.security;

import lombok.extern.slf4j.Slf4j;
import org.cts.bankcore360.account.client.dto.UserDto;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Map;

@Slf4j
@Component
public class SecurityUtils {

    /**
     * Builds a UserDto from the JWT claims stored in SecurityContextHolder.
     * No inter-service HTTP call — purely from the token claims.
     */
    public UserDto getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return null;

        UserDto user = new UserDto();
        user.setEmail(auth.getName());

        Map<String, Object> details = getDetails(auth);
        if (details != null) {
            user.setId(extractLong(details, "userId"));
            user.setBranchId(extractLong(details, "branchId"));
            user.setStatus(details.get("status") != null ? details.get("status").toString() : "ACTIVE");
        }

        auth.getAuthorities().stream().findFirst()
                .ifPresent(a -> user.setRole(a.getAuthority().replace("ROLE_", "")));

        log.debug("getCurrentUser: email={}, role={}, branchId={}, userId={}",
                user.getEmail(), user.getRole(), user.getBranchId(), user.getId());
        return user;
    }

    public String getCurrentUserEmail() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    public Long getCurrentUserId() {
        Map<String, Object> details = getDetails(SecurityContextHolder.getContext().getAuthentication());
        return details != null ? extractLong(details, "userId") : null;
    }

    public Long getCurrentBranchId() {
        Map<String, Object> details = getDetails(SecurityContextHolder.getContext().getAuthentication());
        return details != null ? extractLong(details, "branchId") : null;
    }

    public boolean isCurrentUserCustomer() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER"));
    }

    public boolean isCurrentUserStaff() {
        return !isCurrentUserCustomer();
    }

    public boolean hasRole(String role) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> getDetails(Authentication auth) {
        if (auth != null && auth.getDetails() instanceof Map) {
            return (Map<String, Object>) auth.getDetails();
        }
        return null;
    }

    private Long extractLong(Map<String, Object> details, String key) {
        Object val = details.get(key);
        if (val instanceof Integer) return ((Integer) val).longValue();
        if (val instanceof Long) return (Long) val;
        return null;
    }
}
