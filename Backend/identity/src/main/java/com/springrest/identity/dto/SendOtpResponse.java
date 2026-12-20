package com.springrest.identity.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SendOtpResponse {
    private String message;
    private int cooldownSeconds;
    private int expiresInSeconds;
}
