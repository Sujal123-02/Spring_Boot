package com.springrest.venue.repository;

import com.springrest.venue.entities.Venue;
import com.springrest.venue.enums.VenueStatus;
import com.springrest.venue.enums.VenueType;
import com.springrest.venue.enums.VerificationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface VenueRepository  extends JpaRepository<Venue, UUID> {
    List<Venue> findAllByOrganizerId(UUID organizerId);
    List<Venue> findAllByCityIgnoreCaseAndVenueStatus(String city, VenueStatus venueStatus);
    List<Venue> findAllByVenueTypeAndVenueStatus(VenueType venueType, VenueStatus venueStatus);
    // List<Venue> findAllByVerificationStatus(VerificationStatus verificationStatus);
    // boolean existsByOrganizerIdAndVenueNameIgnoreCaseAndPincode(UUID organizerId, String venueName, String pincode);
    boolean existsByOrganizerIdAndVenueNameIgnoreCaseAndCityIgnoreCase(UUID organizerId, String venueName, String city);

    boolean existsByOrganizerId(UUID organizerId);
}
