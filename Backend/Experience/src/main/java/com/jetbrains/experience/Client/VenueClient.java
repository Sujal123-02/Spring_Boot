package com.jetbrains.experience.Client;

import com.jetbrains.experience.DTO.external.VenueDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.UUID;

@FeignClient(name = "venue-service", url = "${services.venue.url:http://localhost:9003}")
public interface VenueClient {
    @GetMapping("/venue/{venueId}")
    VenueDto getVenueById(@PathVariable("venueId") UUID venueId);
}