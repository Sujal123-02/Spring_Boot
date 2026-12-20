package com.springrest.identity.service;

import com.springrest.identity.dto.SendOtpRequest;
import com.springrest.identity.dto.SendOtpResponse;
import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.OtpPurpose;

public interface OtpService {
    SendOtpResponse sendOtp(SendOtpRequest request);
    void verifyOtp(OtpChannel channel, String target, OtpPurpose purpose, String rawOtp);
    String normalizeAndValidateTarget(OtpChannel channel, String rawTarget);
}