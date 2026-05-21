package com.cts.loanservice.security;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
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
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((request, response, authException) ->
                                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Unauthorized")))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/actuator/**").permitAll()
                        .requestMatchers("/loans/internal/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/loans/apply").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/loans/my").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/loans/{loanId}").hasAnyRole("CUSTOMER", "CSR", "LOAN_MANAGER", "ADMIN", "BRANCH_MANAGER", "COMPLIANCE_OFFICER")
                        .requestMatchers(HttpMethod.GET, "/loans/{loanId}/audit").hasAnyRole("CUSTOMER", "CSR", "LOAN_MANAGER", "ADMIN", "BRANCH_MANAGER", "COMPLIANCE_OFFICER")
                        .requestMatchers("/csr/**").hasRole("CSR")
                        .requestMatchers("/officer/**").hasAnyRole("LOAN_MANAGER", "ADMIN")
                        .requestMatchers("/admin/**").hasAnyRole("ADMIN", "COMPLIANCE_OFFICER", "BRANCH_MANAGER", "LOAN_MANAGER", "CSR")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
