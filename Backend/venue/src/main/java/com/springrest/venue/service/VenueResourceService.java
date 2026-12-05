package com.springrest.venue.service;

import com.springrest.venue.dto.*;
import com.springrest.venue.entities.VenueResource;
import com.springrest.venue.repository.VenueResourceRepository;

import java.util.List;
import java.util.UUID;

public interface VenueResourceService {
    public VenueResourceResponse findById(UUID venueResourceId);
    public List<VenueResourceResponse> findAll();
    public List<VenueResourceResponse> findAllByVenueId(UUID venueResourceId);
    public VenueResourceResponse save(CreateVenueResourceRequest createVenueResourceRequest);
    public VenueResourceResponse update(UUID venueResourceId, UpdateVenueResourceRequest updateVenueResourceRequest);
    public VenueResourceResponse changeVenueResourceStatus(UUID venueResourceId, ChangeResourceStatusRequest changeResourceStatusRequest);
    public String delete(UUID venueResourceId);
}
