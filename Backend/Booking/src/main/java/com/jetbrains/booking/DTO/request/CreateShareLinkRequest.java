package com.jetbrains.booking.DTO.request;

import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
public class CreateShareLinkRequest {
    private UUID sessionId;
    private UUID organizerId;
    private String experienceTitle;
    private String sessionLabel;
    private Instant expiresAt;
}
