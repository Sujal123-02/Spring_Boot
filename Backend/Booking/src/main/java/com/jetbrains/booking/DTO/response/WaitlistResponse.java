package com.jetbrains.booking.DTO.response;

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
    private UUID sessionId;
    private UUID userId;
    private Integer position;
    private Instant createdAt;
}
