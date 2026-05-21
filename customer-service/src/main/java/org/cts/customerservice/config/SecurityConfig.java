package org.cts.customerservice.config;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.cts.customerservice.security.JwtAuthenticationFilter;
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
@EnableMethodSecurity // Enable @PreAuthorize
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
                        // service-to-service (e.g. notification-service fetching customer profile)
                        .requestMatchers("/internal/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/customers/by-user/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/customers/register").permitAll()
                        .requestMatchers(HttpMethod.GET, "/customers").hasAnyRole("ADMIN", "COMPLIANCE_OFFICER", "BRANCH_MANAGER", "CSR")
                        .requestMatchers(HttpMethod.GET, "/customers/kyc-status").hasAnyRole("ADMIN", "COMPLIANCE_OFFICER")
                        .requestMatchers(HttpMethod.GET, "/customers/deleted").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, "/customers/{id}").hasAnyRole("ADMIN", "COMPLIANCE_OFFICER", "BRANCH_MANAGER", "CSR", "CUSTOMER")
                        .requestMatchers(HttpMethod.PATCH, "/customers/{id}/kyc").hasAnyRole("CSR", "COMPLIANCE_OFFICER", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, "/customers/{id}").hasAnyRole("ADMIN", "BRANCH_MANAGER")
                        .requestMatchers(HttpMethod.PATCH, "/customers/{id}/restore").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
