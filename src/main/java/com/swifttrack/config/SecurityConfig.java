package com.swifttrack.config;

import com.swifttrack.entity.User;
import com.swifttrack.repository.UserRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;

import java.util.List;

@Configuration
public class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(UserRepository repo) {
        return email -> repo.findByEmailIgnoreCase(email == null ? "" : email.trim())
                .map(user -> new org.springframework.security.core.userdetails.User(
                        user.getEmail(),
                        user.getPassword(),
                        List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))))
                .orElseThrow(() -> new UsernameNotFoundException(email));
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    SecurityFilterChain filterChain(HttpSecurity http, SecurityContextRepository securityContextRepository) throws Exception {
        return http
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(
                                "/", "/login", "/register", "/sender/login", "/sender/register",
                                "/receiver/login", "/receiver/register", "/admin/login",
                                "/forgot-password", "/reset-password",
                                "/track/**", "/api/public/**", "/api/auth/csrf", "/api/auth/login", "/api/auth/sender/register",
                                "/api/auth/receiver/register", "/css/**", "/js/**", "/images/**"
                        ).permitAll()
                        .requestMatchers("/admin/**", "/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/receiver/**", "/api/receiver/**").hasRole("RECEIVER")
                        .requestMatchers("/agent/**").hasRole("DELIVERY_AGENT")
                        .requestMatchers("/sender/**", "/booking/**", "/dashboard/**")
                        .hasAnyRole("SENDER", "CUSTOMER")
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().authenticated())
                .securityContext(context -> context.securityContextRepository(securityContextRepository))
                .formLogin(form -> form
                        .loginPage("/login")
                        .successHandler((request, response, authentication) -> {
                            String destination = authentication.getAuthorities().stream()
                                    .anyMatch(authority -> authority.getAuthority().equals("ROLE_ADMIN")) ? "/admin"
                                    : authentication.getAuthorities().stream()
                                    .anyMatch(authority -> authority.getAuthority().equals("ROLE_DELIVERY_AGENT")) ? "/agent"
                                    : authentication.getAuthorities().stream()
                                    .anyMatch(authority -> authority.getAuthority().equals("ROLE_RECEIVER")) ? "/receiver"
                                    : "/dashboard";
                            response.sendRedirect(request.getContextPath() + destination);
                        })
                        .failureHandler((request, response, exception) -> {
                            String loginType = request.getParameter("loginPage");
                            String loginPage = "receiver".equals(loginType) ? "/receiver/login"
                                    : "admin".equals(loginType) ? "/admin/login" : "/sender/login";
                            response.sendRedirect(request.getContextPath() + loginPage + "?error");
                        })
                        .permitAll())
                .logout(logout -> logout.logoutSuccessUrl("/").permitAll())
                .build();
    }
}
