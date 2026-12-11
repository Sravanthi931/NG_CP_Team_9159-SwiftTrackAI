package com.swifttrack.config;

import com.swifttrack.entity.User;
import com.swifttrack.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Locale;

@Configuration
public class DataInitializer {
    @Bean
    CommandLineRunner bootstrapAdmin(
            UserRepository users,
            PasswordEncoder encoder,
            @Value("${SWIFTTRACK_ADMIN_EMAIL:}") String adminEmail,
            @Value("${SWIFTTRACK_ADMIN_PASSWORD:}") String adminPassword
    ) {
        return args -> {
            if (adminEmail.isBlank() != adminPassword.isBlank()) {
                throw new IllegalStateException(
                        "Set both SWIFTTRACK_ADMIN_EMAIL and SWIFTTRACK_ADMIN_PASSWORD to bootstrap an admin.");
            }
            if (adminEmail.isBlank()) {
                return;
            }

            String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
            var existing = users.findByEmailIgnoreCase(normalizedEmail);
            if (existing.isPresent()) {
                if (existing.get().getRole() != User.Role.ADMIN) {
                    throw new IllegalStateException("The configured admin email belongs to a non-admin account.");
                }
                return;
            }

            User admin = new User("System Administrator", normalizedEmail, "N/A",
                    encoder.encode(adminPassword), User.Role.ADMIN);
            users.save(admin);
        };
    }
}
