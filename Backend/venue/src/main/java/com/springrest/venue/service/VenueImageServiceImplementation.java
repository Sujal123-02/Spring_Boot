package com.springrest.venue.service;

import com.springrest.venue.dto.CreateVenueImageRequest;
import com.springrest.venue.dto.VenueImageResponse;
import com.springrest.venue.entities.Venue;
import com.springrest.venue.entities.VenueImage;
import com.springrest.venue.enums.VenueStatus;
import com.springrest.venue.exceptionhandler.VenueImageNotFoundException;
import com.springrest.venue.exceptionhandler.VenueNotFoundException;
import com.springrest.venue.repository.VenueImageRepository;
import com.springrest.venue.repository.VenueRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class VenueImageServiceImplementation implements VenueImageService {

    private final VenueImageRepository venueImageRepository;
    private final VenueRepository venueRepository;

    public VenueImageServiceImplementation(
            VenueImageRepository venueImageRepository,
            VenueRepository venueRepository
    ) {
        this.venueImageRepository = venueImageRepository;
        this.venueRepository = venueRepository;
    }

    private VenueImageResponse toResponse(VenueImage image) {
        VenueImageResponse res = new VenueImageResponse();
        res.setImageId(image.getImageId());
        res.setVenueId(image.getVenue().getVenueId());
        res.setStorageKey(image.getStorageKey());
        res.setPrimary(image.isPrimary());
        res.setUploadedAt(image.getUploadedAt());
        return res;
    }

    private Venue getActiveVenue(UUID venueId) {
        if (venueId == null) {
            throw new IllegalArgumentException("Venue Id cannot be null");
        }
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }
        return venue;
    }

    @Override
    public List<VenueImageResponse> findByVenueId(UUID venueId) {
        getActiveVenue(venueId);
        return venueImageRepository.findAllByVenue_VenueIdOrderByUploadedAtAsc(venueId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    @Override
    public VenueImageResponse save(CreateVenueImageRequest request) {
        Venue venue = getActiveVenue(request.getVenueId());
        if (request.getStorageKey() == null || request.getStorageKey().isBlank()) {
            throw new IllegalArgumentException("Storage key cannot be blank");
        }

        List<VenueImage> existing = venueImageRepository.findAllByVenue_VenueIdOrderByUploadedAtAsc(venue.getVenueId());
        boolean makePrimary = request.isPrimary() || existing.isEmpty();

        if (makePrimary && !existing.isEmpty()) {
            for (VenueImage img : existing) {
                if (img.isPrimary()) {
                    img.setPrimary(false);
                }
            }
            venueImageRepository.saveAll(existing);
        }

        VenueImage image = new VenueImage();
        image.setVenue(venue);
        image.setStorageKey(request.getStorageKey().trim());
        image.setPrimary(makePrimary);
        return toResponse(venueImageRepository.saveAndFlush(image));
    }

    @Transactional
    @Override
    public VenueImageResponse makePrimary(UUID imageId) {
        VenueImage target = venueImageRepository.findById(imageId)
                .orElseThrow(() -> new VenueImageNotFoundException("Venue image not found"));
        List<VenueImage> all = venueImageRepository.findAllByVenue_VenueIdOrderByUploadedAtAsc(
                target.getVenue().getVenueId()
        );
        for (VenueImage img : all) {
            img.setPrimary(img.getImageId().equals(imageId));
        }
        venueImageRepository.saveAllAndFlush(all);
        target.setPrimary(true);
        return toResponse(target);
    }

    @Transactional
    @Override
    public String delete(UUID imageId) {
        VenueImage target = venueImageRepository.findById(imageId)
                .orElseThrow(() -> new VenueImageNotFoundException("Venue image not found"));
        UUID venueId = target.getVenue().getVenueId();
        boolean wasPrimary = target.isPrimary();
        venueImageRepository.delete(target);
        venueImageRepository.flush();

        if (wasPrimary) {
            List<VenueImage> remaining = venueImageRepository.findAllByVenue_VenueIdOrderByUploadedAtAsc(venueId);
            if (!remaining.isEmpty()) {
                remaining.get(0).setPrimary(true);
                venueImageRepository.saveAndFlush(remaining.get(0));
            }
        }
        return "Venue image deleted";
    }
}
