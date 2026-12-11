package com.swifttrack.service;

import com.swifttrack.entity.User;
import com.swifttrack.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetServiceTest {
    @Mock private UserRepository users;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private ObjectProvider<JavaMailSender> mailSenders;
    @Mock private JavaMailSender mailSender;

    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        service = new PasswordResetService(users, passwordEncoder, mailSenders, "no-reply@example.com");
        when(mailSenders.getIfAvailable()).thenReturn(mailSender);
        lenient().when(users.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void resetLinkIsOneTimeAndOnlyItsHashIsStored() {
        User user = new User("Sender", "sender@example.com", "123", "old-hash", User.Role.SENDER);
        when(users.findByEmailIgnoreCase("sender@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("new-password")).thenReturn("new-hash");

        service.requestReset(" SENDER@example.com ", "http://localhost:8080");

        ArgumentCaptor<SimpleMailMessage> messageCaptor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());
        Matcher tokenMatcher = Pattern.compile("token=([A-Za-z0-9_-]+)")
                .matcher(messageCaptor.getValue().getText());
        assertTrue(tokenMatcher.find());
        String rawToken = tokenMatcher.group(1);
        assertNotEquals(rawToken, user.getPasswordResetTokenHash());
        assertNotNull(user.getPasswordResetExpiresAt());

        when(users.findByPasswordResetTokenHash(user.getPasswordResetTokenHash())).thenReturn(Optional.of(user));
        assertTrue(service.resetPassword(rawToken, "new-password"));
        assertEquals("new-hash", user.getPassword());
        assertNull(user.getPasswordResetTokenHash());
        assertNull(user.getPasswordResetExpiresAt());
        assertFalse(service.resetPassword(rawToken, "another-password"));
    }

    @Test
    void resetRequestDoesNotSendEmailForUnknownAddress() {
        when(users.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> service.requestReset("unknown@example.com", "http://localhost:8080"));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }
}
