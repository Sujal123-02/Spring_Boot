package com.jetbrains.booking.DTO.request;

import lombok.Data;

@Data
public class StaffVerifyPinRequest {
    private String pin;
    private String qrToken;
    private String passCode;
}
