package com.springrest.venue.repository;

import com.springrest.venue.entities.VenueResource;
import com.springrest.venue.enums.ResourceStatus;
import com.springrest.venue.enums.ResourceType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VenueResourceRepository extends JpaRepository<VenueResource, UUID> {
    List<VenueResource> findAllByVenue_VenueId(UUID venueId);
    List<VenueResource> findAllByVenue_VenueIdAndResourceStatus(UUID venueId, ResourceStatus status);
    List<VenueResource> findAllByVenue_VenueIdAndResourceType(UUID venueId, ResourceType resourceType);
    boolean existsByVenue_VenueIdAndResourceNameIgnoreCase(UUID venueId, String resourceName);
}
