package org.cts.transactionservice.security;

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
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/v3/api-docs").permitAll()
                        .requestMatchers("/transactions/internal/**").authenticated()
                        .requestMatchers(HttpMethod.POST, "/transactions").hasAnyRole("CUSTOMER", "CSR", "BRANCH_MANAGER", "ADMIN")
                        .requestMatchers(HttpMethod.POST, "/transactions/deposit").hasRole("CSR")
                        .requestMatchers(HttpMethod.GET, "/transactions/reference/{ref}").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR")
                        .requestMatchers(HttpMethod.GET, "/transactions/account/{id}").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR", "CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/transactions/me").hasRole("CUSTOMER")
                        .requestMatchers(HttpMethod.GET, "/transactions/range").hasAnyRole("ADMIN", "BRANCH_MANAGER", "CSR")
                        .requestMatchers(HttpMethod.GET, "/transactions").hasAnyRole("ADMIN", "BRANCH_MANAGER")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
