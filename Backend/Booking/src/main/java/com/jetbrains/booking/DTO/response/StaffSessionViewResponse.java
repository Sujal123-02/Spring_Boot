package com.jetbrains.booking.DTO.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class StaffSessionViewResponse {
    private UUID sessionId;
    private UUID organizerId;
    private String experienceTitle;
    private String sessionLabel;
    private Instant expiresAt;
    private List<StaffGuestSummaryResponse> guests;
}
