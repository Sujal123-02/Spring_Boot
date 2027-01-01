package com.springrest.venue.service;

import com.springrest.venue.config.OrganizerOrganizerService;
import com.springrest.venue.dto.*;
import com.springrest.venue.entities.Venue;
import com.springrest.venue.enums.OrganizerStatus;
import com.springrest.venue.enums.VenueStatus;
import com.springrest.venue.enums.VenueType;
import com.springrest.venue.enums.VerificationStatus;
import com.springrest.venue.exceptionhandler.DuplicateVenueException;
import com.springrest.venue.exceptionhandler.OrganizerNotFoundException;
import com.springrest.venue.exceptionhandler.VenueNotFoundException;
import com.springrest.venue.repository.VenueRepository;
import feign.FeignException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class VenueServiceImplementation implements VenueService {
    private final VenueRepository venueRepository;

    private final OrganizerOrganizerService  organizerService;

    public VenueServiceImplementation(VenueRepository venueRepository, OrganizerOrganizerService organizerService) {
        this.venueRepository = venueRepository;
        this.organizerService = organizerService;
    }

    private VenueResponse venueToVenueResponse(Venue venue) {
        VenueResponse venueResponse = new VenueResponse();
        venueResponse.setVenueId(venue.getVenueId());
        venueResponse.setOrganizerId(venue.getOrganizerId());
        venueResponse.setVenueName(venue.getVenueName());
        venueResponse.setDescription(venue.getDescription());
        venueResponse.setVenueType(venue.getVenueType());
        venueResponse.setContactNumber(venue.getContactNumber());
        // venueResponse.setEmail(venue.getEmail());
        venueResponse.setAddress(venue.getAddress());
        venueResponse.setCity(venue.getCity());
        // venueResponse.setState(venue.getState());
        // venueResponse.setPincode(venue.getPincode());
        venueResponse.setLatitude(venue.getLatitude());
        venueResponse.setLongitude(venue.getLongitude());
        venueResponse.setTotalCapacity(venue.getTotalCapacity());
        // venueResponse.setVerificationStatus(venue.getVerificationStatus());
        // venueResponse.setRejectedReason(venue.getRejectedReason());
        venueResponse.setVenueStatus(venue.getVenueStatus());
        venueResponse.setAmenities(
                venue.getAmenities() != null ? new ArrayList<>(venue.getAmenities()) : new ArrayList<>()
        );
        venueResponse.setCreatedAt(venue.getCreatedAt());
        venueResponse.setUpdatedAt(venue.getUpdatedAt());
        return venueResponse;
    }

    private void checkValidOrganizer(Venue venue) {
        UUID organizerId = venue.getOrganizerId();
        try {
            OrganizerDto organizerDto = organizerService.findById(organizerId);
            if (organizerDto == null || organizerDto.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
                throw new OrganizerNotFoundException("Organizer with this Venue no longer exists");
            }
        } catch (FeignException.NotFound e) {
            throw new OrganizerNotFoundException("Organizer with this Venue doesn't exist");
        }
    }

    @Transactional
    @Override
    public VenueResponse save(CreateVenueRequest createVenueRequest) {
        Venue venue = new Venue();
        UUID organizerId = createVenueRequest.getOrganizerId();
        if (organizerId == null) {
            throw new IllegalArgumentException("Organizer Id can't be null");
        }
        venue.setOrganizerId(createVenueRequest.getOrganizerId());
        checkValidOrganizer(venue);
        String venueName =  createVenueRequest.getVenueName();
        if (venueName == null || venueName.isBlank()) {
            throw new IllegalArgumentException("Venue Name cannot be blank");
        } else {
            venue.setVenueName(venueName.trim());
        }

        String description =  createVenueRequest.getDescription();
        if (description == null || description.isBlank()) {
            venue.setDescription(null);
        } else {
            venue.setDescription(description.trim());
        }

        VenueType venueType = createVenueRequest.getVenueType();
        if (venueType != null) {
            venue.setVenueType(venueType);
        } else {
            throw new IllegalArgumentException("Venue Type cannot be null");
        }

        String contactNumber = createVenueRequest.getContactNumber();
        if (contactNumber == null || contactNumber.isBlank()) {
            venue.setContactNumber(null);
        } else {
            venue.setContactNumber(contactNumber.trim());
        }

        // String email = createVenueRequest.getEmail();
        // if (email == null || email.isBlank()) {
        //     venue.setEmail(null);
        // } else {
        //     venue.setEmail(email.trim().toLowerCase());
        // }

        String address =  createVenueRequest.getAddress();
        if  (address == null || address.isBlank()) {
            throw new IllegalArgumentException("Address cannot be blank");
        } else {
            venue.setAddress(address.trim());
        }

        String city =  createVenueRequest.getCity();
        if (city == null || city.isBlank()) {
            throw new IllegalArgumentException("City cannot be blank");
        } else {
            venue.setCity(city.trim());
        }

        // String state = createVenueRequest.getState();
        // if (state == null || state.isBlank()) {
        //     throw new IllegalArgumentException("State cannot be blank");
        // } else {
        //     venue.setState(state.trim());
        // }

        // String pincode = createVenueRequest.getPincode();
        // if (pincode == null || pincode.isBlank()) {
        //     throw new IllegalArgumentException("Pincode cannot be blank");
        // } else {
        //     venue.setPincode(pincode.trim());
        // }
        if (venueRepository.existsByOrganizerIdAndVenueNameIgnoreCaseAndCityIgnoreCase(organizerId, venueName.trim(), city.trim())) {
            throw new DuplicateVenueException("Venue already exists");
        }

        BigDecimal MIN_LAT = BigDecimal.valueOf(-90);
        BigDecimal MAX_LAT = BigDecimal.valueOf(90);
        BigDecimal MIN_LNG = BigDecimal.valueOf(-180);
        BigDecimal MAX_LNG = BigDecimal.valueOf(180);

        BigDecimal latitude = createVenueRequest.getLatitude();
        if (latitude != null && (latitude.compareTo(MIN_LAT) < 0 || latitude.compareTo(MAX_LAT) > 0)) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90");
        } else {
            venue.setLatitude(latitude);
        }

        BigDecimal longitude = createVenueRequest.getLongitude();
        if (longitude != null && (longitude.compareTo(MIN_LNG) < 0 || longitude.compareTo(MAX_LNG) > 0)) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180");
        } else {
            venue.setLongitude(longitude);
        }

        Integer totalCapacity = createVenueRequest.getTotalCapacity();
        if (totalCapacity == null || totalCapacity <= 0) {
            throw new IllegalArgumentException("Incorrect totalCapacity");
        }  else {
            venue.setTotalCapacity(totalCapacity);
        }
        if (createVenueRequest.getAmenities() != null) {
            Set<String> cleanAmenities = new LinkedHashSet<>();
            for (String item : createVenueRequest.getAmenities()) {
                if (item != null && !item.isBlank()) {
                    cleanAmenities.add(item.trim());
                }
            }
            venue.setAmenities(cleanAmenities);
        }
        return venueToVenueResponse(venueRepository.saveAndFlush(venue));
    }

    @Override
    public VenueResponse findById(UUID venueId) {
        Venue venue  = venueRepository.findById(venueId).orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        checkValidOrganizer(venue);
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }
        return venueToVenueResponse(venue);
    }

    @Override
    public List<VenueResponse> findAll() {
        List<Venue> allVenues = venueRepository.findAll();
        List<VenueResponse> venueResponses = new ArrayList<VenueResponse>();
        for (Venue venue : allVenues) {
            if (venue.getVenueStatus()== VenueStatus.ACTIVE) {
                venueResponses.add(venueToVenueResponse(venue));
            }
        }
        return venueResponses;
    }

    @Override
    public List<VenueResponse> findByOrganizerId(UUID organizerId) {
        try {
            OrganizerDto organizerDto = organizerService.findById(organizerId);
            if (organizerDto == null || organizerDto.getOrganizerStatus() == OrganizerStatus.INACTIVE) {
                throw new OrganizerNotFoundException("Organizer not found");
            }
        } catch (FeignException.NotFound e) {
            throw new OrganizerNotFoundException("Organizer not found");
        }
        List<Venue> Venues = venueRepository.findAllByOrganizerId(organizerId);
        List<VenueResponse> venueResponses = new ArrayList<>();
        for (Venue venue : Venues) {
            if (venue.getVenueStatus() != VenueStatus.INACTIVE) {
                venueResponses.add(venueToVenueResponse(venue));
            }
        }
        return venueResponses;
    }

    @Transactional
    @Override
    public VenueResponse update(UUID venueId, UpdateVenueRequest updateVenueRequest) {
        Venue venue = venueRepository.findById(venueId).orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        checkValidOrganizer(venue);
        String venueName = updateVenueRequest.getVenueName();
        String description = updateVenueRequest.getDescription();
        VenueType venueType = updateVenueRequest.getVenueType();
        String contactNumber = updateVenueRequest.getContactNumber();
        // String email = updateVenueRequest.getEmail();
        String address = updateVenueRequest.getAddress();
        String city = updateVenueRequest.getCity();
        // String state = updateVenueRequest.getState();
        // String pincode = updateVenueRequest.getPincode();
        BigDecimal latitude = updateVenueRequest.getLatitude();
        BigDecimal longitude = updateVenueRequest.getLongitude();
        Integer totalCapacity = updateVenueRequest.getTotalCapacity();

        if (venue.getVenueStatus() == VenueStatus.SUSPENDED) {
            throw new IllegalArgumentException("This Venue is SUSPENDED");
        }
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }

        String targetVenueName = (venueName != null && !venueName.isBlank())
                ? venueName.trim()
                : venue.getVenueName();

        String targetCity = (city != null && !city.isBlank())
                ? city.trim()
                : venue.getCity();

        if (!targetVenueName.equalsIgnoreCase(venue.getVenueName()) || !targetCity.equalsIgnoreCase(venue.getCity())) {
            if (venueRepository.existsByOrganizerIdAndVenueNameIgnoreCaseAndCityIgnoreCase(
                    venue.getOrganizerId(), targetVenueName, targetCity)) {
                throw new DuplicateVenueException("Venue already exists");
            }
        }

        if (venueName != null && !venueName.isBlank() && !venueName.equals(venue.getVenueName())) {
            venue.setVenueName(venueName.trim());
        }

        if (description != null) {
            venue.setDescription(description.isBlank() ? null : description.trim());
        }

        if (venueType != null && !venueType.equals(venue.getVenueType())) {
            venue.setVenueType(venueType);
        }

        if (contactNumber != null) {
            venue.setContactNumber(contactNumber.isBlank() ? null : contactNumber.trim());
        }

        // if (email != null && !email.isBlank() && !email.equals(venue.getEmail())) {
        //     venue.setEmail(email.trim().toLowerCase());
        // }

        if (address != null && !address.isBlank() && !address.equals(venue.getAddress())) {
            venue.setAddress(address.trim());
        }

        if (city != null && !city.isBlank() && !city.equals(venue.getCity())) {
            venue.setCity(city.trim());
        }

        // if (state != null && !state.isBlank() && !state.equals(venue.getState())) {
        //     venue.setState(state.trim());
        // }

        // if (pincode != null && !pincode.isBlank() && !pincode.equals(venue.getPincode())) {
        //     venue.setPincode(pincode.trim());
        // }


        BigDecimal MIN_LAT = BigDecimal.valueOf(-90);
        BigDecimal MAX_LAT = BigDecimal.valueOf(90);
        BigDecimal MIN_LNG = BigDecimal.valueOf(-180);
        BigDecimal MAX_LNG = BigDecimal.valueOf(180);

        if (latitude != null && (latitude.compareTo(MIN_LAT) < 0 || latitude.compareTo(MAX_LAT) > 0)) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90");
        } else {
            if (latitude != null) {
                venue.setLatitude(latitude);
            }
        }

        if (longitude != null && (longitude.compareTo(MIN_LNG) < 0 || longitude.compareTo(MAX_LNG) > 0)) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180");
        } else {
            if (longitude != null) {
                venue.setLongitude(longitude);
            }
        }

        if (totalCapacity != null && totalCapacity <= 0) {
            throw new IllegalArgumentException("Incorrect totalCapacity");
        }  else {
            if (totalCapacity != null) {
                venue.setTotalCapacity(totalCapacity);
            }
        }

        if (updateVenueRequest.getAmenities() != null) {
            Set<String> cleanAmenities = new LinkedHashSet<>();
            for (String item : updateVenueRequest.getAmenities()) {
                if (item != null && !item.isBlank()) {
                    cleanAmenities.add(item.trim());
                }
            }
            venue.setAmenities(cleanAmenities);
        }

        return venueToVenueResponse(venueRepository.saveAndFlush(venue));
    }

    /*
    @Transactional
    @Override
    public VenueResponse reviewVenue(UUID venueId, ReviewVenueRequest reviewVenueRequest) {
        Venue venue = venueRepository.findById(venueId).orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }
        checkValidOrganizer(venue);
        VerificationStatus verificationStatus = reviewVenueRequest.getVerificationStatus();
        String rejectedReason = reviewVenueRequest.getRejectedReason();
        if (verificationStatus == null) {
            throw new IllegalArgumentException("Verification status cannot be null");
        }
        if ((verificationStatus == VerificationStatus.REJECTED || verificationStatus == VerificationStatus.REQUIRES_ACTION) && (rejectedReason == null || rejectedReason.isBlank())) {
            throw new IllegalArgumentException("Rejected Reason cannot be blank");
        }
        if (verificationStatus == VerificationStatus.PENDING) {
            throw new IllegalArgumentException("Verification status cannot be PENDING");
        }
        if (verificationStatus == VerificationStatus.UNDER_REVIEW || verificationStatus == VerificationStatus.VERIFIED) {
            venue.setRejectedReason(null);
        } else {
            venue.setRejectedReason(rejectedReason.trim());
        }
        venue.setVerificationStatus(verificationStatus);
        return venueToVenueResponse(venueRepository.saveAndFlush(venue));
    }
    */

    @Transactional
    @Override
    public VenueResponse changeVenueStatus(UUID venueId, RequestChangeVenueStatus requestChangeVenueStatus) {
        Venue venue = venueRepository.findById(venueId).orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }
        checkValidOrganizer(venue);
        VenueStatus venueStatus = requestChangeVenueStatus.getVenueStatus();
        if (venueStatus == null) {
            throw new IllegalArgumentException("Venue status cannot be null");
        }
        if (venueStatus == VenueStatus.INACTIVE) {
            throw new IllegalArgumentException("Venue status cannot be INACTIVE");
        }
        venue.setVenueStatus(venueStatus);

        return venueToVenueResponse(venueRepository.saveAndFlush(venue));
    }

    @Transactional
    @Override
    public String delete(UUID venueId) {
        Venue venue = venueRepository.findById(venueId).orElseThrow(() -> new VenueNotFoundException("Venue not found"));
        if (venue.getVenueStatus() == VenueStatus.INACTIVE) {
            throw new VenueNotFoundException("Venue not found");
        }
        venue.setVenueStatus(VenueStatus.INACTIVE);
        venueRepository.saveAndFlush(venue);
        return "Venue Deleted";
    }
}
