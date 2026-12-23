package com.springrest.organizer.service;

import com.springrest.organizer.config.UserIdentityService;
import com.springrest.organizer.dto.*;
import com.springrest.organizer.entities.Organizer;
import com.springrest.organizer.exceptionHandling.DuplicateOrganizerException;
import com.springrest.organizer.enums.OrganizerStatus;
import com.springrest.organizer.exceptionHandling.OrganizerNotFoundException;
import com.springrest.organizer.exceptionHandling.UserNotFoundException;
import com.springrest.organizer.repository.OrganizerRepository;
import feign.FeignException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class OrganizerServiceImplementation implements OrganizerService {
    private static final Logger logger = LoggerFactory.getLogger(OrganizerServiceImplementation.class);

    private final OrganizerRepository organizerRepository;
    private final UserIdentityService userIdentityService;

    public OrganizerServiceImplementation(OrganizerRepository organizerRepository, UserIdentityService userIdentityService) {
        this.organizerRepository = organizerRepository;
        this.userIdentityService = userIdentityService;
    }

    private OrganizerResponse organizerToOrganizerResponse(Organizer organizer) {
        OrganizerResponse organizerResponse = new OrganizerResponse();
        organizerResponse.setOrganizerId(organizer.getOrganizerId());
        organizerResponse.setUserId(organizer.getUserId());
        organizerResponse.setOrganizerName(organizer.getOrganizerName());
        organizerResponse.setDescription(organizer.getDescription());
        organizerResponse.setCity(organizer.getCity());
        organizerResponse.setLogoUrl(organizer.getLogoUrl());
        organizerResponse.setInstagramHandle(organizer.getInstagramHandle());
        organizerResponse.setWebsiteUrl(organizer.getWebsiteUrl());
        organizerResponse.setVerificationStatus(organizer.getVerificationStatus());
        organizerResponse.setOrganizerStatus(organizer.getOrganizerStatus());
        organizerResponse.setCreatedAt(organizer.getCreatedAt());
        organizerResponse.setUpdatedAt(organizer.getUpdatedAt());
        return organizerResponse;
    }

    @Override
    public List<OrganizerResponse> findAll() {
        List<Organizer> organizers = organizerRepository.findAll();
        List<OrganizerResponse> organizerResponseList = new ArrayList<>();
        for (Organizer organizer : organizers) {
            if (organizer.getOrganizerStatus() == OrganizerStatus.ACTIVE) {
                organizerResponseList.add(organizerToOrganizerResponse(organizer));
            }
        }
        return organizerResponseList;
    }

    @Override
    public OrganizerResponse findById(UUID organizerId) {
        Organizer organizer = organizerRepository.findById(organizerId)
                .orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
        if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found");
        }
        return organizerToOrganizerResponse(organizer);
    }

    @Override
    public OrganizerFullDetail findByUserId(UUID userId) {
        Organizer organizer = organizerRepository.findByUserId(userId);
        if (organizer == null || organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with userId " + userId + " not found");
        }
        try {
            UserDto userDto = userIdentityService.findById(userId);
            OrganizerFullDetail organizerFullDetail = new OrganizerFullDetail();
            organizerFullDetail.setOrganizerId(organizer.getOrganizerId());
            organizerFullDetail.setUserDto(userDto);
            organizerFullDetail.setOrganizerName(organizer.getOrganizerName());
            organizerFullDetail.setDescription(organizer.getDescription());
            organizerFullDetail.setCity(organizer.getCity());
            organizerFullDetail.setLogoUrl(organizer.getLogoUrl());
            organizerFullDetail.setInstagramHandle(organizer.getInstagramHandle());
            organizerFullDetail.setWebsiteUrl(organizer.getWebsiteUrl());
            organizerFullDetail.setVerificationStatus(organizer.getVerificationStatus());
            organizerFullDetail.setOrganizerStatus(organizer.getOrganizerStatus());
            organizerFullDetail.setCreatedAt(organizer.getCreatedAt());
            organizerFullDetail.setUpdatedAt(organizer.getUpdatedAt());
            return organizerFullDetail;
        } catch (FeignException.NotFound feignException) {
            throw new UserNotFoundException("User with id " + userId + " is not verified");
        }
    }

    @Transactional
    @Override
    public OrganizerResponse save(CreateOrganizerRequest createOrganizerRequest) {
        if (createOrganizerRequest.getUserId() == null) {
            throw new IllegalArgumentException("user id cannot be empty");
        }
        if (createOrganizerRequest.getOrganizerName() == null || createOrganizerRequest.getOrganizerName().isBlank()) {
            throw new IllegalArgumentException("organizer name cannot be empty");
        }
        if (organizerRepository.existsByUserId(createOrganizerRequest.getUserId())) {
            throw new DuplicateOrganizerException("You've already started a Host Studio");
        }
        try {
            userIdentityService.findById(createOrganizerRequest.getUserId());
        } catch (FeignException.NotFound feignException) {
            throw new UserNotFoundException("User with id " + createOrganizerRequest.getUserId() + " is not verified");
        }

        Organizer organizer = new Organizer();
        organizer.setUserId(createOrganizerRequest.getUserId());
        organizer.setOrganizerName(createOrganizerRequest.getOrganizerName().trim());
        organizer.setDescription(createOrganizerRequest.getDescription());
        if (createOrganizerRequest.getCity() != null) {
            organizer.setCity(createOrganizerRequest.getCity().trim());
        }
        if (createOrganizerRequest.getLogoUrl() != null) {
            organizer.setLogoUrl(createOrganizerRequest.getLogoUrl().trim());
        }
        if (createOrganizerRequest.getInstagramHandle() != null) {
            organizer.setInstagramHandle(createOrganizerRequest.getInstagramHandle().trim());
        }
        if (createOrganizerRequest.getWebsiteUrl() != null) {
            organizer.setWebsiteUrl(createOrganizerRequest.getWebsiteUrl().trim());
        }

        Organizer organizerSaved = organizerRepository.saveAndFlush(organizer);

        try {
            userIdentityService.promoteToOrganizer(createOrganizerRequest.getUserId());
        } catch (Exception ex) {
            logger.warn("Organizer {} created, but role promotion in identity-service failed: {}",
                    organizerSaved.getOrganizerId(), ex.getMessage());
        }

        return organizerToOrganizerResponse(organizerSaved);
    }

    @Transactional
    @Override
    public OrganizerResponse update(UpdateOrganizerRequest updateOrganizerRequest, UUID organizerId) {
        if (updateOrganizerRequest.getOrganizerName() == null || updateOrganizerRequest.getOrganizerName().isBlank()) {
            throw new IllegalArgumentException("organizer name cannot be empty");
        }
        Organizer organizer = organizerRepository.findById(organizerId)
                .orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
        if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found");
        }
        organizer.setOrganizerName(updateOrganizerRequest.getOrganizerName().trim());
        if (updateOrganizerRequest.getDescription() != null) {
            organizer.setDescription(updateOrganizerRequest.getDescription());
        }
        if (updateOrganizerRequest.getCity() != null) {
            organizer.setCity(updateOrganizerRequest.getCity().trim());
        }
        if (updateOrganizerRequest.getLogoUrl() != null) {
            organizer.setLogoUrl(updateOrganizerRequest.getLogoUrl().trim());
        }
        if (updateOrganizerRequest.getInstagramHandle() != null) {
            organizer.setInstagramHandle(updateOrganizerRequest.getInstagramHandle().trim());
        }
        if (updateOrganizerRequest.getWebsiteUrl() != null) {
            organizer.setWebsiteUrl(updateOrganizerRequest.getWebsiteUrl().trim());
        }
        Organizer organizerSaved = organizerRepository.saveAndFlush(organizer);
        return organizerToOrganizerResponse(organizerSaved);
    }

    @Transactional
    @Override
    public String delete(UUID organizerId) {
        Organizer organizer = organizerRepository.findById(organizerId)
                .orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
        if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found");
        }
        organizer.setOrganizerStatus(OrganizerStatus.INACTIVE);
        organizerRepository.saveAndFlush(organizer);
        return "Organizer with organizerId " + organizerId + " was deleted";
    }
}
