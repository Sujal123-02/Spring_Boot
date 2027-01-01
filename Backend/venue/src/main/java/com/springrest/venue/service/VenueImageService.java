package com.springrest.venue.service;

import com.springrest.venue.dto.CreateVenueImageRequest;
import com.springrest.venue.dto.VenueImageResponse;

import java.util.List;
import java.util.UUID;

public interface VenueImageService {
    List<VenueImageResponse> findByVenueId(UUID venueId);
    VenueImageResponse save(CreateVenueImageRequest request);
    VenueImageResponse makePrimary(UUID imageId);
    String delete(UUID imageId);
}
