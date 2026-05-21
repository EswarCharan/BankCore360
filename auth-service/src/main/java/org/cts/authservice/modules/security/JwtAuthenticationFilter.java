package org.cts.authservice.modules.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * ✅ STATELESS JWT Authentication Filter
 *
 * Responsibilities:
 *   1. Extract JWT from Authorization header
 *   2. Validate token signature & expiry (NO DB calls)
 *   3. Extract claims from JWT
 *   4. Build Authentication object with roles from JWT
 *   5. Store in SecurityContext
 *
 * ✅ Design Principles:
 *   - Zero database access during request processing
 *   - Fast, suitable for high-traffic microservices
 *   - All authorization data comes from JWT claims
 *   - Spring Security uses extracted authorities for @PreAuthorize checks
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtUtils jwtUtils;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        try {
            //extract jwt from authorisation Filter
            String jwt = extractJwtFromRequest(request);

            if (StringUtils.hasText(jwt)) {
                // Validate: signature & expiry (stateless, no DB)
                if (jwtUtils.validateToken(jwt)) {
                    // Extract claims from JWT
                    String email = jwtUtils.getEmailFromToken(jwt);
                    Long userId = jwtUtils.getUserIdFromToken(jwt);
                    List<String> roles = jwtUtils.getRolesFromToken(jwt);
                    Long branchId = jwtUtils.getBranchIdFromToken(jwt);
                    String userType = jwtUtils.getUserTypeFromToken(jwt);
                    String status = jwtUtils.getStatusFromToken(jwt);

                    if (StringUtils.hasText(email) &&
                        SecurityContextHolder.getContext().getAuthentication() == null) {

                        //  Build authorities from JWT roles
                        List<SimpleGrantedAuthority> authorities = (roles != null ? roles : List.of())
                                .stream()
                                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                                .collect(Collectors.toList());

                        //  Build Authentication object from JWT claims
                        UsernamePasswordAuthenticationToken authToken =
                                new UsernamePasswordAuthenticationToken(
                                        email,           // principal
                                        null,            // credentials (JWT already validated)
                                        authorities);    // authorities from JWT

                        // Optional: Store additional details from JWT in authentication details
                        Map<String, Object> details = new HashMap<>();
                        details.put("userId", userId);
                        details.put("userType", userType);
                        details.put("status", status);
                        if (branchId != null) {
                            details.put("branchId", branchId);
                        }
                        authToken.setDetails(details);

                        SecurityContextHolder.getContext().setAuthentication(authToken);

                        log.debug("Authenticated user [email={}, userId={}, roles={}, status={}] for URI [{}]",
                                email, userId, roles, status, request.getRequestURI());
                    }
                } else {
                    log.debug("Invalid JWT token for URI [{}]", request.getRequestURI());
                }
            }
        } catch (Exception e) {
            log.error("Cannot set user authentication for request [{}]: {} {}",
                    request.getRequestURI(), e.getClass().getSimpleName(), e.getMessage());
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Extracts the Bearer token from the Authorization header.
     *
     * @param request the incoming HTTP request
     * @return JWT string, or null if no Bearer token found
     */
    private String extractJwtFromRequest(HttpServletRequest request) {
        String headerValue = request.getHeader("Authorization");

        if (StringUtils.hasText(headerValue) && headerValue.startsWith("Bearer ")) {
            return headerValue.substring(7);
        }
        return null;
    }
}
