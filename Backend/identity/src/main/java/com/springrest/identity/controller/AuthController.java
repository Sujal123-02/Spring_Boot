package com.springrest.identity.controller;

import com.springrest.identity.dto.*;
import com.springrest.identity.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/otp/send")
    public ResponseEntity<SendOtpResponse> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        return ResponseEntity.ok(authService.sendOtp(request));
    }

    @PostMapping("/register/otp")
    public ResponseEntity<AuthResponse> registerWithOtp(@Valid @RequestBody RegisterOtpRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.registerWithOtp(request));
    }

    @PostMapping("/login/otp")
    public ResponseEntity<AuthResponse> loginWithOtp(@Valid @RequestBody LoginOtpRequest request) {
        return ResponseEntity.ok(authService.loginWithOtp(request));
    }

    @PostMapping("/oauth/google")
    public ResponseEntity<AuthResponse> authenticateWithGoogle(@Valid @RequestBody GoogleOAuthRequest request) {
        return ResponseEntity.ok(authService.authenticateWithGoogle(request));
    }

    @PostMapping("/contact/verify")
    public ResponseEntity<UserResponse> verifyContact(
            @Valid @RequestBody VerifyContactRequest request,
            Authentication authentication
    ) {
        UUID userId = (UUID) authentication.getPrincipal();
        return ResponseEntity.ok(authService.verifyContact(userId, request));
    }
}
