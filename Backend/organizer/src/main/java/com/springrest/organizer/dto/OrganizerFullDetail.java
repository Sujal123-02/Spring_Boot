package com.springrest.organizer.dto;

import com.springrest.organizer.enums.OrganizerStatus;
import com.springrest.organizer.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class OrganizerFullDetail {
    private UUID organizerId;
    private UserDto userDto;
    private String organizerName;
    private String description;
    private String city;
    private String logoUrl;
    private String instagramHandle;
    private String websiteUrl;
    private VerificationStatus verificationStatus;
    private OrganizerStatus organizerStatus;
    private Instant createdAt;
    private Instant updatedAt;
}
