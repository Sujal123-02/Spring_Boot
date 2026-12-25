package com.jetbrains.experience.Service.impl;

import com.jetbrains.experience.DTO.request.CreateExperienceRequest;
import com.jetbrains.experience.DTO.request.UpdateExperienceRequest;
import com.jetbrains.experience.DTO.response.ExperienceResponse;
import com.jetbrains.experience.Exception.CategoryNotFoundException;
import com.jetbrains.experience.Exception.ExperienceNotFoundException;
import com.jetbrains.experience.Mapper.ExperienceMapper;
import com.jetbrains.experience.Repository.CategoryRepo;
import com.jetbrains.experience.Repository.ExperienceRepo;
import com.jetbrains.experience.Service.ExperienceService;
import com.jetbrains.experience.entity.Category;
import com.jetbrains.experience.entity.Experience;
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
     private final CategoryRepo categoryRepo;
    private final ExperienceMapper experienceMapper;
    private final OrganizerClient organizerClient;
    private final VenueClient venueClient;


    @Override
    public ExperienceResponse createExperience(CreateExperienceRequest request) {

            log.info("CreatingExperience : {}",request.getTitle());

            Category category = categoryRepo.findById(request.getCategoryId()).orElseThrow(()->{
                log.error("Category not found : {}",request.getCategoryId());

                return new CategoryNotFoundException(request.getCategoryId());
            });

        OrganizerDto organizer = organizerClient.getOrganizerById(request.getOrganizerId());
        VenueDto venue = venueClient.getVenueById(request.getVenueId());

            Experience experience = Experience.builder()
                    .organizerId(request.getOrganizerId())
                    .category(category)
                    .venueId(request.getVenueId())
                    .title(request.getTitle())
                    .description(request.getDescription())
                    .coverImage(request.getCoverImage())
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
        log.info("Getting Experience : {}",id);
        Experience experience = experienceRepo.findById(id).orElseThrow(()->new ExperienceNotFoundException(id));
        return experienceMapper.toResponse(experience);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExperienceResponse> GetAllExperiences() {
        log.info("Getting All Experiences");

        return experienceRepo.findAll().stream().map(experienceMapper::toResponse).collect(Collectors.toList());
    }

    @Override
    public ExperienceResponse updateExperience(UUID id, UpdateExperienceRequest updatedExperience) {

        log.info("Updating Experience : {}",id);

        Experience experience = experienceRepo.findById(id).orElseThrow(()->new ExperienceNotFoundException(id));
        if (updatedExperience.getVenueId() != null) {
            experience.setVenueId(updatedExperience.getVenueId());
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
        Experience result = experienceRepo.save(experience);

        return experienceMapper.toResponse(result);


    }

    @Override
    public void deleteExperience(UUID id) {
        log.info("Deleting Experience : {}",id);
        Experience experience = experienceRepo.findById(id).orElseThrow(()->new ExperienceNotFoundException(id));
        experienceRepo.delete(experience);



    }
}
