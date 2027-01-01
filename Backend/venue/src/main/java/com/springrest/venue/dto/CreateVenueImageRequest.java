package com.springrest.venue.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class CreateVenueImageRequest {
    private UUID venueId;
    private String storageKey;
    private boolean primary;
}
