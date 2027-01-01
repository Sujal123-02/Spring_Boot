package com.jetbrains.booking.DTO.external;

import lombok.Data;

import java.util.UUID;

@Data
public class NotificationResponseDto {
    private UUID notificationId;
    private String recipient;
    private String status;
}
