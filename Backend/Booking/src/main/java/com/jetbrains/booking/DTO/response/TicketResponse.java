package com.jetbrains.booking.DTO.response;

import com.jetbrains.booking.enums.TicketStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketResponse {
    private UUID ticketId;
    private UUID bookingId;
    private UUID activityId;
    private UUID userId;
    private String qrToken;
    private String passCode;
    private TicketStatus ticketStatus;
    private LocalDateTime issuedAt;
    private LocalDateTime checkedInAt;
}
