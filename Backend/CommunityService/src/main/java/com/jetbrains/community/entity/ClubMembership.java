package com.jetbrains.community.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "community_club_memberships",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_club_user", columnNames = {"club_id", "user_id"})
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClubMembership {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "membership_id")
    private UUID membershipId;

    @Column(name = "club_id", nullable = false)
    private UUID clubId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "user_name", nullable = false, length = 120)
    private String userName;

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String role = "MEMBER";

    @Builder.Default
    @Column(nullable = false, length = 20)
    private String status = "APPROVED";

    @Column(name = "neighborhood", length = 120)
    private String neighborhood;

    @Builder.Default
    @Column(name = "sessions_attended", nullable = false)
    private Integer sessionsAttended = 0;

    @Column(name = "experience_level", length = 80)
    private String experienceLevel;

    @Builder.Default
    @Column(name = "coming_solo", nullable = false)
    private Boolean comingSolo = true;

    @Column(name = "join_note", length = 500)
    private String joinNote;

    @CreationTimestamp
    @Column(name = "joined_at", updatable = false)
    private Instant joinedAt;
}
