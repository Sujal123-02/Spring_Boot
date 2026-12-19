package org.example.notificationservice.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.example.notificationservice.Entities.NotificationChannel;
import org.example.notificationservice.Entities.NotificationStatus;
import org.example.notificationservice.Entities.NotificationType;

import java.time.LocalDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class OtpResponse {
    private UUID notificationId;
    private String recipient;
    private NotificationType notificationType;
    private NotificationChannel channel;
    private String subject;
    private NotificationStatus status;
    private LocalDateTime createdAt;
    private LocalDateTime sentAt;
}
