package org.example.notificationservice.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.example.notificationservice.Entities.NotificationChannel;
import org.example.notificationservice.Entities.NotificationType;


@Getter
@Setter
@NoArgsConstructor
public class SendOtpRequest {
    private String recipient;
    private NotificationType notificationType;
    private NotificationChannel channel;
    private String subject;
    private String message;
}
