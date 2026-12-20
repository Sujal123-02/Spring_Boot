package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class ClubMemberResponse {
    private UUID membershipId;
    private UUID clubId;
    private String clubName;
    private String clubSlug;
    private UUID userId;
    private String userName;
    private String role;
    private String status;
    private String neighborhood;
    private Integer sessionsAttended;
    private String experienceLevel;
    private Boolean comingSolo;
    private String joinNote;
    private Instant joinedAt;
}
