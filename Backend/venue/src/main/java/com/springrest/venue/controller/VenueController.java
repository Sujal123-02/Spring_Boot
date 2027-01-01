package com.springrest.venue.controller;

import com.springrest.venue.dto.*;
import com.springrest.venue.service.VenueService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/venue")
public class VenueController {
    private final VenueService venueService;
    public VenueController(VenueService venueService) {
        this.venueService = venueService;
    }

    @GetMapping("/{venueId}")
    public VenueResponse findById(@PathVariable UUID venueId) {
        return venueService.findById(venueId);
    }

    @GetMapping
    public List<VenueResponse> findAll() {
        return venueService.findAll();
    }

    @GetMapping("/organizer/{organizerId}")
    public List<VenueResponse> findByOrganizerId(@PathVariable UUID organizerId) {
        return venueService.findByOrganizerId(organizerId);
    }

    @PostMapping
    public VenueResponse save(@RequestBody CreateVenueRequest createVenueRequest) {
        return venueService.save(createVenueRequest);
    }

    @PutMapping("/{venueId}")
    public VenueResponse update(@PathVariable UUID venueId, @RequestBody UpdateVenueRequest updateVenueRequest) {
        return venueService.update(venueId, updateVenueRequest);
    }

    // @PatchMapping("/{venueId}/review")
    // public VenueResponse reviewVenue(@PathVariable UUID venueId, @RequestBody ReviewVenueRequest reviewVenueRequest) {
    //     return venueService.reviewVenue(venueId, reviewVenueRequest);
    // }

    @PatchMapping("/{venueId}/status")
    public  VenueResponse changeVenueStatus(@PathVariable UUID venueId, @RequestBody RequestChangeVenueStatus requestChangeVenueStatus) {
        return venueService.changeVenueStatus(venueId, requestChangeVenueStatus);
    }

    @DeleteMapping("/{venueId}")
    public String delete(@PathVariable UUID venueId) {
        return venueService.delete(venueId);
    }
}
