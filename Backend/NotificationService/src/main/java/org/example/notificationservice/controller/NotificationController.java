package org.example.notificationservice.controller;

import org.example.notificationservice.dto.OtpResponse;
import org.example.notificationservice.dto.SendOtpRequest;
import org.example.notificationservice.service.NotificationService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/notification")
public class NotificationController {
    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @PostMapping("/send")
    public OtpResponse sendOtp(@RequestBody SendOtpRequest  sendOtpRequest) {
        return notificationService.sendOtp(sendOtpRequest);
    }
}
