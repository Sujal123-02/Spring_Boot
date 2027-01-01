package com.springrest.identity.service;

import com.springrest.identity.dto.*;

import java.util.UUID;

public interface AuthService {
    SendOtpResponse sendOtp(SendOtpRequest request);
    AuthResponse registerWithOtp(RegisterOtpRequest request);
    AuthResponse loginWithOtp(LoginOtpRequest request);
    AuthResponse authenticateWithGoogle(GoogleOAuthRequest request);
    UserResponse verifyContact(UUID userId, VerifyContactRequest request);
}
