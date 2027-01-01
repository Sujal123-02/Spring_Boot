package com.jetbrains.experience.Service.impl;

import com.jetbrains.experience.DTO.request.CreateExperienceRequest;
import com.jetbrains.experience.DTO.request.UpdateExperienceRequest;
import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.Exception.ExperienceNotFoundException;
import com.jetbrains.experience.Mapper.ExperienceMapper;
import com.jetbrains.experience.Repository.ExperienceRepo;
import com.jetbrains.experience.Service.ExperienceService;
import com.jetbrains.experience.entity.Experience;
import com.jetbrains.experience.enums.ApprovalStatus;
import com.jetbrains.experience.enums.ExperienceCategory;
import com.jetbrains.experience.enums.ExperienceStatus;
import com.jetbrains.experience.enums.Visibility;
import lombok.Builder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.jetbrains.experience.Client.OrganizerClient;
import com.jetbrains.experience.Client.VenueClient;
import com.jetbrains.experience.DTO.external.OrganizerDto;
import com.jetbrains.experience.DTO.external.VenueDto;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class ExperienceServiceImpl implements ExperienceService {

    private final ExperienceRepo experienceRepo;
    private final ExperienceMapper experienceMapper;
    private final OrganizerClient organizerClient;
    private final VenueClient venueClient;

    private String resolveCustomCategory(ExperienceCategory category, String customCategory) {
        if (category == ExperienceCategory.OTHER) {
            if (customCategory == null || customCategory.isBlank()) {
                throw new IllegalArgumentException("Please enter a custom category label when selecting Other.");
            }
            return customCategory.trim();
        }
        return null;
    }

    @Override
    public ExperienceResponse createExperience(CreateExperienceRequest request) {

        log.info("CreatingExperience : {}", request.getTitle());

        String cleanCustomCategory = resolveCustomCategory(request.getCategory(), request.getCustomCategory());

        OrganizerDto organizer = organizerClient.getOrganizerById(request.getOrganizerId());
        VenueDto venue = venueClient.getVenueById(request.getVenueId());

        ExperienceStatus status = request.getStatus() != null ? request.getStatus() : ExperienceStatus.DRAFT;
        ApprovalStatus approvalStatus = status == ExperienceStatus.PUBLISHED
                ? ApprovalStatus.APPROVED
                : ApprovalStatus.PENDING;

        Experience experience = Experience.builder()
                .organizerId(request.getOrganizerId())
                .category(request.getCategory())
                .customCategory(cleanCustomCategory)
                .venueId(request.getVenueId())
                .title(request.getTitle())
                .description(request.getDescription())
                .coverImage(request.getCoverImage())
                .visibility(request.getVisibility() != null ? request.getVisibility() : Visibility.PUBLIC)
                .status(status)
                .approvalStatus(approvalStatus)
                .vibeTags(request.getVibeTags() != null ? new HashSet<>(request.getVibeTags()) : new HashSet<>())
                .included(request.getIncluded() != null ? new ArrayList<>(request.getIncluded()) : new ArrayList<>())
                .requirements(request.getRequirements() != null ? new ArrayList<>(request.getRequirements()) : new ArrayList<>())
                .galleryImages(request.getGalleryImages() != null ? new ArrayList<>(request.getGalleryImages()) : new ArrayList<>())
                .itinerary(request.getItinerary() != null ? new ArrayList<>(request.getItinerary()) : new ArrayList<>())
                .build();
        Experience result = experienceRepo.save(experience);

        return experienceMapper.toResponse(result);

    }

    @Override
    @Transactional(readOnly = true)
    public ExperienceResponse getExperienceById(UUID id) {
        log.info("Getting Experience : {}", id);
        Experience experience = experienceRepo.findById(id).orElseThrow(() -> new ExperienceNotFoundException(id));
        return experienceMapper.toResponse(experience);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExperienceResponse> GetAllExperiences() {
        log.info("Getting Published Experiences");

        return experienceRepo.findByStatusAndApprovalStatusAndVisibilityNot(
                        ExperienceStatus.PUBLISHED,
                        ApprovalStatus.APPROVED,
                        Visibility.PRIVATE)
                .stream()
                .map(experienceMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExperienceResponse> getExperiencesByOrganizer(UUID organizerId) {
        log.info("Getting Experiences for organizer : {}", organizerId);
        return experienceRepo.findByOrganizerId(organizerId)
                .stream()
                .map(experienceMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ExperienceResponse updateExperience(UUID id, UpdateExperienceRequest updatedExperience) {

        log.info("Updating Experience : {}", id);

        Experience experience = experienceRepo.findById(id).orElseThrow(() -> new ExperienceNotFoundException(id));
        if (updatedExperience.getVenueId() != null) {
            experience.setVenueId(updatedExperience.getVenueId());
        }
        if (updatedExperience.getCategory() != null) {
            experience.setCategory(updatedExperience.getCategory());
            experience.setCustomCategory(
                    resolveCustomCategory(updatedExperience.getCategory(), updatedExperience.getCustomCategory())
            );
        } else if (experience.getCategory() == ExperienceCategory.OTHER && updatedExperience.getCustomCategory() != null) {
            experience.setCustomCategory(
                    resolveCustomCategory(ExperienceCategory.OTHER, updatedExperience.getCustomCategory())
            );
        }
        experience.setTitle(updatedExperience.getTitle());
        experience.setDescription(updatedExperience.getDescription());
        experience.setCoverImage(updatedExperience.getCoverImage());
        if (updatedExperience.getVibeTags() != null) {
            experience.setVibeTags(new HashSet<>(updatedExperience.getVibeTags()));
        }
        if (updatedExperience.getIncluded() != null) {
            experience.setIncluded(new ArrayList<>(updatedExperience.getIncluded()));
        }
        if (updatedExperience.getRequirements() != null) {
            experience.setRequirements(new ArrayList<>(updatedExperience.getRequirements()));
        }
        if (updatedExperience.getGalleryImages() != null) {
            experience.setGalleryImages(new ArrayList<>(updatedExperience.getGalleryImages()));
        }
        if (updatedExperience.getItinerary() != null) {
            experience.setItinerary(new ArrayList<>(updatedExperience.getItinerary()));
        }
        if (updatedExperience.getVisibility() != null) {
            experience.setVisibility(updatedExperience.getVisibility());
        }
        if (updatedExperience.getStatus() != null) {
            experience.setStatus(updatedExperience.getStatus());
            if (updatedExperience.getStatus() == ExperienceStatus.PUBLISHED) {
                experience.setApprovalStatus(ApprovalStatus.APPROVED);
            }
        }
        Experience result = experienceRepo.save(experience);

        return experienceMapper.toResponse(result);

    }

    @Override
    public void deleteExperience(UUID id) {
        log.info("Deleting Experience : {}", id);
        Experience experience = experienceRepo.findById(id).orElseThrow(() -> new ExperienceNotFoundException(id));
        experienceRepo.delete(experience);

    }
}
