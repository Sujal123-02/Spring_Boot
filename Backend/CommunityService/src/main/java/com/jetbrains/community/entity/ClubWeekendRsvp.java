package com.jetbrains.community.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "community_weekend_rsvps",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_rsvp_club_user", columnNames = {"club_id", "user_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClubWeekendRsvp {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "rsvp_id")
    private UUID rsvpId;

    @Column(name = "club_id", nullable = false)
    private UUID clubId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "user_name", nullable = false, length = 120)
    private String userName;

    @Column(name = "neighborhood", length = 120)
    private String neighborhood;

    @Builder.Default
    @Column(name = "going_solo", nullable = false)
    private Boolean goingSolo = true;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
