package org.cts.bankcore360.account.config;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.cts.bankcore360.account.security.JwtAuthenticationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/v3/api-docs").permitAll()
                        .requestMatchers(HttpMethod.POST, "/accounts").hasAnyRole("ADMIN", "CSR", "BRANCH_MANAGER")
                        .requestMatchers(HttpMethod.GET, "/accounts").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR")
                        .requestMatchers(HttpMethod.GET, "/accounts/me").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/accounts/{id}").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR", "CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/accounts/number/{num}").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR", "CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/accounts/customer/{id}").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR", "CUSTOMER", "COMPLIANCE_OFFICER")
                        .requestMatchers(HttpMethod.PATCH, "/accounts/{id}/status").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
