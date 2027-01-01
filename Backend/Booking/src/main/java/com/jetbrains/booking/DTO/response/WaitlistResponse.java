package com.jetbrains.booking.DTO.response;

import com.jetbrains.booking.enums.WaitlistStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WaitlistResponse {

    private UUID waitlistId;

    private WaitlistStatus status;

    private Instant offeredAt;

    private Instant offerExpiresAt;

    private UUID bookingId;
    private UUID sessionId;
    private UUID userId;
    private Instant createdAt;
}
