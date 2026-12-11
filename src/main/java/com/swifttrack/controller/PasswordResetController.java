package com.swifttrack.controller;

import com.swifttrack.dto.ForgotPasswordForm;
import com.swifttrack.dto.ResetPasswordForm;
import com.swifttrack.service.PasswordResetService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
public class PasswordResetController {
    private final PasswordResetService passwordResetService;
    private final String publicBaseUrl;

    public PasswordResetController(
            PasswordResetService passwordResetService,
            @Value("${app.public-base-url:http://localhost:8080}") String publicBaseUrl) {
        this.passwordResetService = passwordResetService;
        this.publicBaseUrl = publicBaseUrl;
    }

    @GetMapping("/forgot-password")
    public String forgotPassword(Model model) {
        model.addAttribute("form", new ForgotPasswordForm());
        return "forgot-password";
    }

    @PostMapping("/forgot-password")
    public String requestReset(@Valid @ModelAttribute("form") ForgotPasswordForm form,
                               BindingResult result,
                               Model model) {
        if (result.hasErrors()) {
            model.addAttribute("error", "Enter a valid email address.");
            return "forgot-password";
        }

        try {
            passwordResetService.requestReset(form.getEmail(), publicBaseUrl);
            model.addAttribute("sent", true);
        } catch (IllegalStateException | MailException exception) {
            model.addAttribute("error", exception instanceof MailException
                    ? "The reset email could not be sent. Please try again later."
                    : exception.getMessage());
        }
        return "forgot-password";
    }

    @GetMapping("/reset-password")
    public String resetPassword(@RequestParam(required = false) String token, Model model) {
        ResetPasswordForm form = new ResetPasswordForm();
        form.setToken(token);
        model.addAttribute("form", form);
        return "reset-password";
    }

    @PostMapping("/reset-password")
    public String updatePassword(@Valid @ModelAttribute("form") ResetPasswordForm form,
                                 BindingResult result,
                                 Model model) {
        if (result.hasErrors()) {
            model.addAttribute("error", "Use a password between 8 and 100 characters.");
            return "reset-password";
        }
        if (!form.getPassword().equals(form.getConfirmPassword())) {
            model.addAttribute("error", "The passwords do not match.");
            return "reset-password";
        }
        if (!passwordResetService.resetPassword(form.getToken(), form.getPassword())) {
            model.addAttribute("error", "This reset link is invalid or expired. Request a new one.");
            return "reset-password";
        }
        return "redirect:/login?reset";
    }
}
