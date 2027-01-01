package com.springrest.identity.config;

import com.springrest.identity.dto.NotificationResponse;
import com.springrest.identity.dto.NotificationSendRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "NotificationService", url = "${services.notification.url:http://localhost:9007}")
public interface NotificationClient {
    @PostMapping("/notification/send")
    public NotificationResponse sendOtp(@RequestBody NotificationSendRequest notificationSendRequest);
}
