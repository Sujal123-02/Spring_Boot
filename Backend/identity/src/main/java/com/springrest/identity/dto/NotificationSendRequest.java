package com.springrest.identity.dto;

import com.springrest.identity.enums.OtpChannel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class NotificationSendRequest {
    private String recipient;
    private String notificationType;
    private OtpChannel channel;
    private String subject;
    private String message;
}
