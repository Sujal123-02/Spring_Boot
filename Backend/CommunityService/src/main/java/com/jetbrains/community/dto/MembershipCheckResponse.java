package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class MembershipCheckResponse {
    private Boolean isMember;
    private Boolean clubFound;
    private UUID clubId;
    private String clubName;
    private String slug;
    private String joinPolicy;
    private String status;
}
