package com.jetbrains.booking.DTO.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TicketVerifyRequest {

    private String qrToken;

    private String passCode;

    private UUID organizerId;

    private UUID activeSessionId;

    private UUID bookingId;

    private List<UUID> participantIds;

    private boolean allRemaining;
}
