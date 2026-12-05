package com.springrest.venue.dto;

import com.springrest.venue.enums.OrganizerStatus;
import com.springrest.venue.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class OrganizerDto {
    private UUID organizerId;
    private UUID userId;
    private String organizerName;
    private String description;
    private VerificationStatus verificationStatus;
    private OrganizerStatus organizerStatus;
    private Instant createdAt;
    private Instant updatedAt;
}
