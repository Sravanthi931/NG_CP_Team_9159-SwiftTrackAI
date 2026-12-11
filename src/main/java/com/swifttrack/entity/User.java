package com.swifttrack.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.Locale;

@Entity
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    private String name;

    @Email
    @NotBlank
    @Column(unique = true)
    private String email;

    @NotBlank
    private String phone;

    private String address;

    @NotBlank
    @Size(min = 8, max = 100)
    private String password;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private Role role = Role.CUSTOMER;

    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(length = 64, unique = true)
    private String passwordResetTokenHash;

    private LocalDateTime passwordResetExpiresAt;

    public enum Role {
        ADMIN, SENDER, RECEIVER, CUSTOMER, DELIVERY_AGENT
    }

    public User() {
    }

    public User(String name, String email, String phone, String password, Role role) {
        this.name = name;
        setEmail(email);
        this.phone = phone;
        this.password = password;
        this.role = role;
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String value) { name = value; }
    public String getEmail() { return email; }
    public void setEmail(String value) {
        email = value == null ? null : value.trim().toLowerCase(Locale.ROOT);
    }
    public String getPhone() { return phone; }
    public void setPhone(String value) { phone = value; }
    public String getAddress() { return address; }
    public void setAddress(String value) { address = value; }
    public String getPassword() { return password; }
    public void setPassword(String value) { password = value; }
    public Role getRole() { return role; }
    public void setRole(Role value) { role = value; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public String getPasswordResetTokenHash() { return passwordResetTokenHash; }
    public void setPasswordResetTokenHash(String value) { passwordResetTokenHash = value; }
    public LocalDateTime getPasswordResetExpiresAt() { return passwordResetExpiresAt; }
    public void setPasswordResetExpiresAt(LocalDateTime value) { passwordResetExpiresAt = value; }
}
