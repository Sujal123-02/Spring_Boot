package com.springrest.venue.service;

import com.springrest.venue.dto.*;
import com.springrest.venue.entities.Venue;
import com.springrest.venue.entities.VenueResource;
import com.springrest.venue.enums.ResourceStatus;
import com.springrest.venue.exceptionhandler.VenueResourceNotFoundException;
import com.springrest.venue.repository.VenueResourceRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class VenueResourceServiceImplementation  implements VenueResourceService {
    private final VenueResourceRepository venueResourceRepository;
    private final VenueService venueService;
    public VenueResourceServiceImplementation(VenueResourceRepository venueResourceRepository, VenueService venueService) {
        this.venueResourceRepository = venueResourceRepository;
        this.venueService = venueService;
    }

    private VenueResourceResponse venueResourceToVenueResourceResponse(VenueResource venueResource) {
        VenueResourceResponse venueResourceResponse = new VenueResourceResponse();
        venueResourceResponse.setResourceId(venueResource.getResourceId());
        venueResourceResponse.setVenueId(venueResource.getVenue().getVenueId());
        venueResourceResponse.setResourceName(venueResource.getResourceName());
        venueResourceResponse.setResourceType(venueResource.getResourceType());
        venueResourceResponse.setCapacity(venueResource.getCapacity());
        venueResourceResponse.setDescription(venueResource.getDescription());
        venueResourceResponse.setResourceStatus(venueResource.getResourceStatus());
        return venueResourceResponse;
    }
    
    @Override
    public VenueResourceResponse findById(UUID venueResourceId) {
        VenueResource venueResource = venueResourceRepository.findById(venueResourceId).orElseThrow(() -> new VenueResourceNotFoundException("Venue Resource with id: " + venueResourceId + " not found"));
        venueService.findById(venueResource.getVenue().getVenueId());
        if (venueResource.getResourceStatus() == ResourceStatus.INACTIVE) {
            throw new VenueResourceNotFoundException("Venue Resource with id: " + venueResourceId + " not found");
        }
        return venueResourceToVenueResourceResponse(venueResource);
    }

    @Override
    public List<VenueResourceResponse> findAll() {
        return List.of();
    }

    @Override
    public List<VenueResourceResponse> findAllByVenueId(UUID venueResourceId) {
        return List.of();
    }

    @Override
    public VenueResourceResponse save(CreateVenueResourceRequest createVenueResourceRequest) {
        return null;
    }

    @Override
    public VenueResourceResponse update(UUID venueResourceId, UpdateVenueResourceRequest updateVenueResourceRequest) {
        return null;
    }

    @Override
    public VenueResourceResponse changeVenueResourceStatus(UUID venueResourceId, ChangeResourceStatusRequest changeResourceStatusRequest) {
        return null;
    }

    @Override
    public String delete(UUID venueResourceId) {
        return "";
    }
}
