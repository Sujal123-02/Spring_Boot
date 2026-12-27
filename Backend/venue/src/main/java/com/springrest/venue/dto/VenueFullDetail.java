package com.springrest.venue.dto;

import com.springrest.venue.enums.VenueStatus;
import com.springrest.venue.enums.VenueType;
import com.springrest.venue.enums.VerificationStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class VenueFullDetail {
    private UUID venueId;
    private OrganizerDto organizerDto;
    private String venueName;
    private String description;
    private VenueType venueType;
    private String contactNumber;
    // private String email;
    private String address;
    private String city;
    // private String state;
    // private String pincode;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private Integer totalCapacity;
    // private VerificationStatus verificationStatus;
    // private String rejectedReason;
    private VenueStatus venueStatus;
    private List<String> amenities;
    private Instant createdAt;
    private Instant updatedAt;
}
