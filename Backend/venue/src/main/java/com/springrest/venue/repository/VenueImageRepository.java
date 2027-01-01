package com.springrest.venue.repository;

import com.springrest.venue.entities.VenueImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VenueImageRepository extends JpaRepository<VenueImage, UUID> {
    List<VenueImage> findAllByVenue_VenueIdOrderByUploadedAtAsc(UUID venueId);
}
