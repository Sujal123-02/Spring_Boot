package com.jetbrains.booking.DTO.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class ShareLinkResponse {
    private String shareToken;
    private String pin;
    private UUID sessionId;
    private UUID organizerId;
    private String experienceTitle;
    private String sessionLabel;
    private Instant expiresAt;
}
