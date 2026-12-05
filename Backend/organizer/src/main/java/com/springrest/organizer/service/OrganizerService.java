package com.springrest.organizer.service;

import com.springrest.organizer.dto.CreateOrganizerRequest;
import com.springrest.organizer.dto.OrganizerFullDetail;
import com.springrest.organizer.dto.OrganizerResponse;
import com.springrest.organizer.dto.UpdateOrganizerRequest;

import java.util.List;
import java.util.UUID;

public interface OrganizerService {
    public List<OrganizerResponse> findAll();
    public OrganizerResponse findById(UUID organizerId);
    public OrganizerFullDetail findByUserId(UUID userId);
    public OrganizerResponse save(CreateOrganizerRequest createOrganizerRequest);
    public OrganizerResponse update(UpdateOrganizerRequest updateOrganizerRequest, UUID organizerId);
    public String delete(UUID organizerId);
}
