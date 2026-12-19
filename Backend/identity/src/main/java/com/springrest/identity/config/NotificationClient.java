package com.springrest.identity.config;

import com.springrest.identity.dto.NotificationResponse;
import com.springrest.identity.dto.NotificationSendRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient("NotificationService")
public interface NotificationClient {
    @PostMapping("/notification/send")
    public NotificationResponse sendOtp(@RequestBody NotificationSendRequest notificationSendRequest);
}
