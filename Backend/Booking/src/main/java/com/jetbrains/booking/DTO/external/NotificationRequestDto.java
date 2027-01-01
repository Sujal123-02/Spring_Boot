package com.jetbrains.booking.DTO.external;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequestDto {
    private String recipient;
    private String notificationType;
    private String channel;
    private String subject;
    private String message;
}
