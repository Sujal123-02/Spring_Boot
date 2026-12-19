package com.springrest.identity.service;

import com.springrest.identity.dto.*;

public interface AuthService {
    SendOtpResponse sendOtp(SendOtpRequest request);
    AuthResponse registerWithOtp(RegisterOtpRequest request);
    AuthResponse loginWithOtp(LoginOtpRequest request);
}