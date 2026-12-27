package com.springrest.venue.entities;

import com.springrest.venue.enums.VenueType;
import com.springrest.venue.enums.VenueStatus;
// import com.springrest.venue.enums.VerificationStatus;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class Venue {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID venueId;

    // Ye Organizer Service ka Reference hai Foreign keys nahi!!
    @Column(name="organizer_id", nullable = false, updatable = false)
    private UUID organizerId;

    @Column(nullable = false, length = 150)
    private String venueName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private VenueType venueType;

    @Column(length = 20 /*, nullable = false */)
    private String contactNumber;

    // @Column(length = 150)
    // private String email;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false, length = 100)
    private String city;

    // @Column(nullable = false, length = 100)
    // private String state;

    // @Column(nullable = false, length = 10)
    // private String pincode;

    @Column(precision = 10, scale = 7)
    private BigDecimal latitude;

    @Column(precision = 10, scale = 7)
    private BigDecimal longitude;

    private Integer totalCapacity;

    // @Enumerated(EnumType.STRING)
    // @Column(nullable = false, length = 30)
    // private VerificationStatus verificationStatus =
    //         VerificationStatus.PENDING;

    // @Column(length = 500)
    // private String rejectedReason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VenueStatus venueStatus = VenueStatus.ACTIVE;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "venue_amenities",
            joinColumns = @JoinColumn(name = "venue_id")
    )
    @Column(name = "amenity_name", nullable = false, length = 100)
    private Set<String> amenities = new LinkedHashSet<>();

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;
}