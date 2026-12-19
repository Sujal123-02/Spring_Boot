package org.example.notificationservice.service;

import org.example.notificationservice.dto.OtpResponse;
import org.example.notificationservice.dto.SendOtpRequest;

public interface NotificationService {
    public OtpResponse sendOtp(SendOtpRequest sendOtpRequest);
}
