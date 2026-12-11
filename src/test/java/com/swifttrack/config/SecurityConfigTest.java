package com.swifttrack.config;

import com.swifttrack.entity.User;
import com.swifttrack.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SecurityConfigTest {
    @Test
    void userLookupTrimsWhitespaceFromEmail() {
        UserRepository repository = mock(UserRepository.class);
        User user = new User("Sender", "sender@example.com", "123", "encoded", User.Role.SENDER);
        when(repository.findByEmailIgnoreCase("sender@example.com")).thenReturn(Optional.of(user));

        UserDetails details = new SecurityConfig().userDetailsService(repository)
                .loadUserByUsername("  sender@example.com  ");

        assertEquals("sender@example.com", details.getUsername());
        verify(repository).findByEmailIgnoreCase("sender@example.com");
    }
}
