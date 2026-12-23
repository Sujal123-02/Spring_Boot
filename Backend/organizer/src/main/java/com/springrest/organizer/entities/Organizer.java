package com.springrest.organizer.entities;

import com.springrest.organizer.enums.VerificationStatus;
import com.springrest.organizer.enums.OrganizerStatus;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_organizer_user",
                        columnNames = "user_id"
                )
        }
)
@Getter
@Setter
@RequiredArgsConstructor
public class Organizer {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID organizerId;

    @Column(nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 120)
    private String organizerName;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 40)
    private String city;

    @Column(length = 500)
    private String logoUrl;

    @Column(length = 100)
    private String instagramHandle;

    @Column(length = 250)
    private String websiteUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private VerificationStatus verificationStatus =
            VerificationStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrganizerStatus organizerStatus = OrganizerStatus.ACTIVE;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;
}
