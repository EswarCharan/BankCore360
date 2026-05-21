package org.cts.authservice.modules.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Utility class for generating, parsing, and validating JWT tokens.
 *
 * ✅ STATELESS JWT Strategy:
 *   - Token contains ALL authorization data (roles, branchId, status, userType)
 *   - Validation only checks signature & expiry
 *   - NO database lookups during validation
 *   - Fast, scalable, suitable for microservices
 *
 * JWT Claims Structure:
 *   sub        → email (unique user identifier)
 *   userId     → Long (user ID)
 *   roles      → ["ROLE_ADMIN", "ROLE_CSR"] (list of authorities)
 *   branchId   → Long (nullable, system-wide roles like ADMIN don't need it)
 *   userType   → "STAFF" | "CUSTOMER"
 *   status     → "ACTIVE" | "INACTIVE" | "SUSPENDED"
 *   iat        → issuance timestamp
 *   exp        → expiry timestamp
 */
@Slf4j
@Component
public class JwtUtils {

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Value("${app.jwt.expiration-ms}")
    private long jwtExpirationMs;

    // ── Constants ────────────────────────────────────────────────────

    public static final String ROLES_CLAIM = "roles";
    public static final String BRANCH_ID_CLAIM = "branchId";
    public static final String USER_TYPE_CLAIM = "userType";
    public static final String STATUS_CLAIM = "status";
    public static final String USER_ID_CLAIM = "userId";

    // ── Token Generation ────────────────────────────────────────────


    public String generateToken(Authentication authentication) {
        UserDetails userPrincipal = (UserDetails) authentication.getPrincipal();
        String email = userPrincipal.getUsername();

        // Extract roles from authorities (e.g., "ROLE_ADMIN" → "ADMIN")
        List<String> roles = userPrincipal.getAuthorities().stream()
                .map(auth -> auth.getAuthority().replace("ROLE_", ""))
                .collect(Collectors.toList());

        return buildToken(email, roles);
    }

  //Helps building token with claims
    public String generateTokenWithClaims(String email, Long userId, List<String> roles,
                                          Long branchId, String userType, String status) {
        return buildTokenWithClaims(email, userId, roles, branchId, userType, status);
    }

    /**
     * @deprecated Use {@link #generateTokenWithClaims(String, Long, List, Long, String, String)} instead
     */
    @Deprecated
    public String generateTokenFromEmail(String email) {
        return buildToken(email, List.of());
    }

    // ── Token Parsing ───────────────────────────────────────────────


    public String getEmailFromToken(String token) {
        return parseClaims(token).getSubject();
    }


    public Long getUserIdFromToken(String token) {
        return parseClaims(token).get(USER_ID_CLAIM, Long.class);
    }


    @SuppressWarnings("unchecked")
    public List<String> getRolesFromToken(String token) {
        return parseClaims(token).get(ROLES_CLAIM, List.class);
    }


    public Long getBranchIdFromToken(String token) {
        try {
            return parseClaims(token).get(BRANCH_ID_CLAIM, Long.class);
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Extracts user type from the token.
     *
     * @param token the JWT string
     * @return "STAFF" or "CUSTOMER"
     */
    public String getUserTypeFromToken(String token) {
        return parseClaims(token).get(USER_TYPE_CLAIM, String.class);
    }


    public String getStatusFromToken(String token) {
        return parseClaims(token).get(STATUS_CLAIM, String.class);
    }

    /**
     *  Only checks signature & expiry.
     *  true if token signature is valid and not expired
     */
    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token);
            // If we reach here, signature is valid
            return !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    /**
     * @deprecated Use {@link #validateToken(String)} instead (stateless validation)
     */
    @Deprecated
    public boolean validateToken(String token, UserDetails userDetails) {
        try {
            String email = getEmailFromToken(token);
            return email.equals(userDetails.getUsername()) && !isTokenExpired(token);
        } catch (JwtException | IllegalArgumentException e) {
            log.error("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    // ── Private Helpers ─────────────────────────────────────────────


    private String buildToken(String subject, List<String> roles) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + jwtExpirationMs);

        return Jwts.builder()
                .setSubject(subject)
                .claim(ROLES_CLAIM, roles)
                .setIssuedAt(now)
                .setExpiration(expiry)
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    /**
     * Builds token with all custom claims.
     */
    private String buildTokenWithClaims(String email, Long userId, List<String> roles,
                                        Long branchId, String userType, String status) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + jwtExpirationMs);

        var builder = Jwts.builder()
                .setSubject(email)
                .claim(USER_ID_CLAIM, userId)
                .claim(ROLES_CLAIM, roles)
                .claim(USER_TYPE_CLAIM, userType)
                .claim(STATUS_CLAIM, status)
                .setIssuedAt(now)
                .setExpiration(expiry);

        // Only add branchId if not null
        if (branchId != null) {
            builder.claim(BRANCH_ID_CLAIM, branchId);
        }

        return builder
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    private Claims parseClaims(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(getSigningKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private boolean isTokenExpired(String token) {
        return parseClaims(token).getExpiration().before(new Date());
    }

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes());
    }
}