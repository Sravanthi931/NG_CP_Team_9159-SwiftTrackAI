package com.swifttrack.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class ForgotPasswordForm {
    @NotBlank
    @Email
    private String email;

    public String getEmail() { return email; }
    public void setEmail(String value) { email = value; }
}
