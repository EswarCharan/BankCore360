package org.cts.authservice.modules.security;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.cts.authservice.modules.user.entity.User;
import org.cts.authservice.modules.user.enums.UserStatus;
import org.cts.authservice.modules.user.repository.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {
    private final UserRepository userRepository;

    /**
     * Loads a User entity by email and wraps it in a Spring Security UserDetails.
     *
     * @param email the login email
     * @return UserDetails for the authenticated user
     * @throws UsernameNotFoundException if no user exists with the given email
     */
    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> {
                    log.warn("Authentication failed — user not found: {}", email);
                    return new UsernameNotFoundException(
                            "User not found with email: " + email);
                });

        // Role is prefixed with ROLE_ as required by Spring Security

        SimpleGrantedAuthority authority =
                new SimpleGrantedAuthority("ROLE_" + user.getRole().name());

        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getEmail())
                .password(user.getPassword())
                .authorities(List.of(authority))
                .accountExpired(false)
                .accountLocked(user.getStatus()==UserStatus.SUSPENDED)
                .credentialsExpired(false)
                .disabled(user.getStatus()==UserStatus.INACTIVE)
                .build();
    }
}
