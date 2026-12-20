package com.jetbrains.community.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "community_clubs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommunityClub {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "club_id")
    private UUID clubId;

    @Column(name = "slug", unique = true, nullable = false, length = 100)
    private String slug;

    @Column(name = "experience_ref", length = 120)
    private String experienceRef;

    @Column(nullable = false, length = 160)
    private String name;

    @Column(name = "host_name", nullable = false, length = 100)
    private String hostName;

    @Column(nullable = false, length = 100)
    private String cadence;

    @Column(nullable = false, length = 60)
    private String city;

    @Column(nullable = false, length = 140)
    private String neighborhood;

    @Column(name = "club_tag", length = 60)
    private String clubTag;

    @Column(nullable = false, length = 600)
    private String description;

    @Column(name = "host_note", length = 600)
    private String hostNote;

    @Column(name = "image_url", length = 300)
    private String imageUrl;

    @Builder.Default
    @Column(name = "member_count", nullable = false)
    private Integer memberCount = 12;

    @Builder.Default
    @Column(name = "join_policy", nullable = false, length = 30)
    private String joinPolicy = "OPEN";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private Instant createdAt;
}
