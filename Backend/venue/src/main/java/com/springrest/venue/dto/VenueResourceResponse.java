package com.springrest.venue.dto;

import com.springrest.venue.enums.ResourceStatus;
import com.springrest.venue.enums.ResourceType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class VenueResourceResponse {
    private UUID resourceId;
    private UUID venueId;
    private String resourceName;
    private ResourceType resourceType;
    private Integer capacity;
    private String description;
    private ResourceStatus resourceStatus;
}
