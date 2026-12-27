package com.springrest.venue.service;

import com.springrest.venue.dto.*;
import com.springrest.venue.enums.VenueStatus;

import java.util.List;
import java.util.UUID;

public interface VenueService {
    public VenueResponse save(CreateVenueRequest createVenueRequest);
    public VenueResponse findById(UUID venueId);
    public List<VenueResponse> findAll();
    public List<VenueResponse> findByOrganizerId(UUID organizerId);
    public VenueResponse update(UUID id, UpdateVenueRequest updateVenueRequest);
    // public VenueResponse reviewVenue(UUID venueId, ReviewVenueRequest reviewVenueRequest);
    public VenueResponse changeVenueStatus(UUID id, RequestChangeVenueStatus requestChangeVenueStatus);
    public String delete(UUID venueId);
}
