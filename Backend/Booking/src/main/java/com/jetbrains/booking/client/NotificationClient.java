package com.jetbrains.booking.client;

import com.jetbrains.booking.DTO.external.NotificationRequestDto;
import com.jetbrains.booking.DTO.external.NotificationResponseDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "notification-service", url = "${services.notification.url:http://localhost:9007}")
public interface NotificationClient {

    @PostMapping("/notification/send")
    NotificationResponseDto sendNotification(@RequestBody NotificationRequestDto request);
}
