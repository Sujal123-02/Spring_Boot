package com.springrest.identity.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class NotificationResponse {
    private UUID notificationId;
    private String recipient;
    private String notificationType;
    private String channel;
    private String subject;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime sentAt;
}
