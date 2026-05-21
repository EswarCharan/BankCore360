package org.cts.bankcore360.account.security;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Minimal UserDetailsService kept to satisfy Spring Security auto-configuration.
 * Authentication is handled entirely by JwtAuthenticationFilter using JWT claims.
 * This bean is not used during request processing.
 */
@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // Not called — JWT filter populates SecurityContext directly from token claims.
        return User.builder()
                .username(username)
                .password("")
                .authorities(List.of())
                .build();
    }
}
