package com.swifttrack.service;

import com.swifttrack.entity.User;
import com.swifttrack.repository.UserRepository;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Locale;
import java.util.Optional;

@Service
public class PasswordResetService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 32;
    private static final int TOKEN_VALID_MINUTES = 30;

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final ObjectProvider<JavaMailSender> mailSenders;
    private final String senderAddress;

    public PasswordResetService(UserRepository users,
                                PasswordEncoder passwordEncoder,
                                ObjectProvider<JavaMailSender> mailSenders,
                                @Value("${app.mail.from:no-reply@swifttrack.local}") String senderAddress) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.mailSenders = mailSenders;
        this.senderAddress = senderAddress;
    }

    @Transactional
    public void requestReset(String email, String publicBaseUrl) {
        JavaMailSender mailSender = mailSenders.getIfAvailable();
        if (mailSender == null) {
            throw new IllegalStateException("Password reset email is unavailable because email delivery is not configured.");
        }

        Optional<User> account = users.findByEmailIgnoreCase(normalizeEmail(email));
        if (account.isEmpty()) {
            return;
        }

        String token = newToken();
        User user = account.get();
        user.setPasswordResetTokenHash(hashToken(token));
        user.setPasswordResetExpiresAt(LocalDateTime.now().plusMinutes(TOKEN_VALID_MINUTES));
        users.save(user);

        String resetUrl = UriComponentsBuilder.fromUriString(publicBaseUrl)
                .path("/reset-password")
                .queryParam("token", token)
                .build()
                .encode()
                .toUriString();
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderAddress);
        message.setTo(user.getEmail());
        message.setSubject("Reset your SwiftTrack password");
        message.setText("Use this one-time link within 30 minutes to reset your SwiftTrack password:\n\n"
                + resetUrl + "\n\nIf you did not request this, you can ignore this email.");
        mailSender.send(message);
    }

    @Transactional
    public boolean resetPassword(String token, String newPassword) {
        if (token == null || token.isBlank()) {
            return false;
        }

        Optional<User> matchingUser = users.findByPasswordResetTokenHash(hashToken(token));
        if (matchingUser.isEmpty()) {
            return false;
        }

        User user = matchingUser.get();
        if (user.getPasswordResetExpiresAt() == null
                || !user.getPasswordResetExpiresAt().isAfter(LocalDateTime.now())) {
            clearToken(user);
            users.save(user);
            return false;
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        clearToken(user);
        users.save(user);
        return true;
    }

    private static String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable.", exception);
        }
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static void clearToken(User user) {
        user.setPasswordResetTokenHash(null);
        user.setPasswordResetExpiresAt(null);
    }
}
