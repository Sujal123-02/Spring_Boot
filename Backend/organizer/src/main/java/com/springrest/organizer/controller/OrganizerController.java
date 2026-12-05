package com.springrest.organizer.controller;

import com.springrest.organizer.dto.CreateOrganizerRequest;
import com.springrest.organizer.dto.OrganizerFullDetail;
import com.springrest.organizer.dto.OrganizerResponse;
import com.springrest.organizer.dto.UpdateOrganizerRequest;
import com.springrest.organizer.service.OrganizerService;
import com.springrest.organizer.service.OrganizerServiceImplementation;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/organizer")
public class OrganizerController {
    private final OrganizerService organizerService;
    public OrganizerController(OrganizerService organizerService) {
        this.organizerService = organizerService;
    }

    @GetMapping
    public List<OrganizerResponse> findAll() {
        return organizerService.findAll();
    }

    @GetMapping("/{organizerId}")
    public OrganizerResponse findById(@PathVariable UUID organizerId) {
        return organizerService.findById(organizerId);
    }

    @GetMapping("/user/{userId}")
    public OrganizerFullDetail findByUserId (@PathVariable UUID userId) {
        return organizerService.findByUserId(userId);
    }

    @PostMapping
    public OrganizerResponse save(@RequestBody CreateOrganizerRequest createOrganizerRequest) {
        return organizerService.save(createOrganizerRequest);
    }

    @PutMapping("/{organizerId}")
    public OrganizerResponse update(@RequestBody UpdateOrganizerRequest updateOrganizerRequest, @PathVariable UUID organizerId) {
        return organizerService.update(updateOrganizerRequest, organizerId);
    }

    @DeleteMapping("/{organizerId}")
    public String delete(@PathVariable UUID organizerId) {
        return organizerService.delete(organizerId);
    }


}
