package com.springrest.venue.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class VenueImageResponse {
    private UUID imageId;
    private UUID venueId;
    private String storageKey;
    private boolean primary;
    private Instant uploadedAt;
}
