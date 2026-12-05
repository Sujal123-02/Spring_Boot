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
public class UpdateVenueResourceRequest {
    private String resourceName;
    private ResourceType resourceType;
    private Integer capacity;
    private String description;
}
