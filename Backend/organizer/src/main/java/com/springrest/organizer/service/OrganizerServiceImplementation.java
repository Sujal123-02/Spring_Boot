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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class OrganizerServiceImplementation implements OrganizerService {
    private final OrganizerRepository organizerRepository;
    private final UserIdentityService  userIdentityService;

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
        for (Organizer organizer: organizers) {
            if (organizer.getOrganizerStatus() == OrganizerStatus.ACTIVE) {
                organizerResponseList.add(organizerToOrganizerResponse(organizer));
            }
        }
        return organizerResponseList;
    }

    @Override
    public OrganizerResponse findById(UUID organizerId) {
        Organizer organizer = organizerRepository.findById(organizerId).orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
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
//            if (userDto.getStatus() == UserStatus.PENDING_VERIFICATION) {
//                throw new NotVerifiedUserException("User with id " + userId + " is not verified");
//            } else if (userDto.getRole() != Role.ORGANIZER || userDto.getStatus() != UserStatus.ACTIVE) {
//                throw new NotVerifiedUserException("User with id " + userId + " is not verified");
//            }
            OrganizerFullDetail organizerFullDetail = new OrganizerFullDetail();
            organizerFullDetail.setOrganizerId(organizer.getOrganizerId());
            organizerFullDetail.setUserDto(userDto);
            organizerFullDetail.setOrganizerName(organizer.getOrganizerName());
            organizerFullDetail.setDescription(organizer.getDescription());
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
        Organizer organizer = new Organizer();
        if (organizerRepository.existsByUserId(createOrganizerRequest.getUserId())) {
            throw new DuplicateOrganizerException("User with id " + createOrganizerRequest.getUserId() + " already exists");
        }
        try {
            UserDto userDto = userIdentityService.findById(createOrganizerRequest.getUserId());
        } catch (FeignException.NotFound feignException) {
            throw new UserNotFoundException("User with id " + createOrganizerRequest.getUserId() + " is not verified");
        }
//       if (userDto.getStatus() == UserStatus.PENDING_VERIFICATION) {
//            throw new NotVerifiedUserException("User with id " + createOrganizerRequest.getUserId() + " is not verified");
//        }
//        if (userDto.getRole() != Role.ORGANIZER || userDto.getStatus() != UserStatus.ACTIVE) {
//            throw new NotVerifiedUserException("User with id " + createOrganizerRequest.getUserId() + " is not verified");
//        }
        organizer.setUserId(createOrganizerRequest.getUserId());
        organizer.setOrganizerName(createOrganizerRequest.getOrganizerName());
        organizer.setDescription(createOrganizerRequest.getDescription());
        Organizer organizerSaved = organizerRepository.saveAndFlush(organizer);
        return organizerToOrganizerResponse(organizerSaved);
    }

    @Transactional
    @Override
    public OrganizerResponse update(UpdateOrganizerRequest updateOrganizerRequest, UUID organizerId) {
        if (updateOrganizerRequest.getOrganizerName() == null || updateOrganizerRequest.getOrganizerName().isBlank()) {
            throw new IllegalArgumentException("organizer name cannot be empty");
        }
        Organizer organizer = organizerRepository.findById(organizerId).orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
        if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found");
        }
        organizer.setOrganizerName(updateOrganizerRequest.getOrganizerName());
        if (updateOrganizerRequest.getDescription() != null) {
            organizer.setDescription(updateOrganizerRequest.getDescription());
        }
        Organizer organizerSaved = organizerRepository.saveAndFlush(organizer);
        return organizerToOrganizerResponse(organizerSaved);
    }

    @Transactional
    @Override
    public String delete(UUID organizerId) {
        Organizer organizer = organizerRepository.findById(organizerId).orElseThrow(() -> new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found"));
        if (organizer.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
            throw new OrganizerNotFoundException("Organizer with organizerId " + organizerId + " not found");
        }
        organizer.setOrganizerStatus(OrganizerStatus.INACTIVE);
        organizerRepository.saveAndFlush(organizer);
        return "Organizer with organizerId " + organizerId + " was deleted";
    }
}
