package com.jetbrains.booking.DTO.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketVerifyRequest {

    private String qrToken;

    private String passCode;

    private UUID organizerId;

    private UUID activeSessionId;
}
