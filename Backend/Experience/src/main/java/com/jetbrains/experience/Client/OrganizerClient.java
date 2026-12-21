package com.jetbrains.experience.Client;

import com.jetbrains.experience.DTO.external.OrganizerDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import java.util.UUID;

@FeignClient(name = "organizer-service", url = "${services.organizer.url:http://localhost:9002}")
public interface OrganizerClient {
    @GetMapping("/organizer/{organizerId}")
    OrganizerDto getOrganizerById(@PathVariable("organizerId") UUID organizerId);
}