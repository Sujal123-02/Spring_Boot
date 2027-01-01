package com.springrest.venue.controller;

import com.springrest.venue.dto.CreateVenueImageRequest;
import com.springrest.venue.dto.VenueImageResponse;
import com.springrest.venue.service.VenueImageService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/venue-image")
public class VenueImageController {

    private final VenueImageService venueImageService;

    public VenueImageController(VenueImageService venueImageService) {
        this.venueImageService = venueImageService;
    }

    @GetMapping("/venue/{venueId}")
    public List<VenueImageResponse> findByVenueId(@PathVariable UUID venueId) {
        return venueImageService.findByVenueId(venueId);
    }

    @PostMapping
    public VenueImageResponse save(@RequestBody CreateVenueImageRequest request) {
        return venueImageService.save(request);
    }

    @PatchMapping("/{imageId}/primary")
    public VenueImageResponse makePrimary(@PathVariable UUID imageId) {
        return venueImageService.makePrimary(imageId);
    }

    @DeleteMapping("/{imageId}")
    public String delete(@PathVariable UUID imageId) {
        return venueImageService.delete(imageId);
    }
}
