package com.swifttrack.controller;

import com.swifttrack.dto.AccountView;
import com.swifttrack.dto.LoginRequest;
import com.swifttrack.dto.UserRegistrationRequest;
import com.swifttrack.entity.User;
import com.swifttrack.service.SwiftTrackService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthApiController {
    private final SwiftTrackService service;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;

    public AuthApiController(SwiftTrackService service,
                             AuthenticationManager authenticationManager,
                             SecurityContextRepository securityContextRepository) {
        this.service = service;
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
    }

    @GetMapping("/me")
    public AccountView currentAccount(Principal principal) {
        return AccountView.from(service.user(principal.getName()));
    }

    @GetMapping("/csrf")
    public Map<String, String> csrfToken(@RequestAttribute("_csrf") CsrfToken csrfToken) {
        return Map.of(
                "headerName", csrfToken.getHeaderName(),
                "parameterName", csrfToken.getParameterName(),
                "token", csrfToken.getToken());
    }

    @PostMapping("/login")
    public AccountView login(@Valid @RequestBody LoginRequest request,
                             HttpServletRequest servletRequest,
                             HttpServletResponse servletResponse) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
            if (servletRequest.getSession(false) == null) {
                servletRequest.getSession(true);
            }
            servletRequest.changeSessionId();
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            securityContextRepository.saveContext(context, servletRequest, servletResponse);
            return AccountView.from(service.user(authentication.getName()));
        } catch (AuthenticationException ex) {
            SecurityContextHolder.clearContext();
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
    }

    @PostMapping("/sender/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountView registerSender(@Valid @RequestBody UserRegistrationRequest request) {
        return register(request, User.Role.SENDER);
    }

    @PostMapping("/receiver/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AccountView registerReceiver(@Valid @RequestBody UserRegistrationRequest request) {
        return register(request, User.Role.RECEIVER);
    }

    private AccountView register(UserRegistrationRequest request, User.Role role) {
        try {
            return AccountView.from(service.register(request.toUser(), role));
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, ex.getMessage());
        }
    }
}
