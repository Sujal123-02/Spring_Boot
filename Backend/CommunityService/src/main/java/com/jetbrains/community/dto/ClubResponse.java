package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ClubResponse {
    private UUID clubId;
    private String slug;
    private String experienceRef;
    private String name;
    private String hostName;
    private String cadence;
    private String city;
    private String neighborhood;
    private String clubTag;
    private String description;
    private String hostNote;
    private String imageUrl;
    private Integer memberCount;
    private Long postsCount;
    private Long rsvpCount;
    private Long pendingRequestsCount;
    private String joinPolicy;
    private String membershipStatus;
    private Boolean isJoined;
    private List<String> pullingUpInitials;
    private List<String> pullingUpNames;
}
