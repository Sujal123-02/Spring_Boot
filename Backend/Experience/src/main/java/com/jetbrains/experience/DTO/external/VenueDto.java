package com.jetbrains.experience.DTO.external;

import lombok.Data;
import java.util.UUID;

@Data
public class VenueDto {
    private UUID venueId;
    private UUID organizerId;
    private String venueName;
    private String city;
    private Integer totalCapacity;
    private String verificationStatus;
    private String venueStatus;
}