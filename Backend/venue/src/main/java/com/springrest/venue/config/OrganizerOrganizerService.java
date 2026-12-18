package com.springrest.venue.config;

import com.springrest.venue.dto.OrganizerDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

@FeignClient("organizer-service")
public interface OrganizerOrganizerService {
    @GetMapping("/organizer/{organizerId}")
    public OrganizerDto findById(@PathVariable UUID organizerId);
}
