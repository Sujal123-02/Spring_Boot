package com.jetbrains.booking.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "session_share_links")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SessionShareLink {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "share_id")
    private UUID shareId;

    @Column(name = "share_token", nullable = false, unique = true, length = 128)
    private String shareToken;

    @Column(name = "pin", nullable = false, length = 10)
    private String pin;

    @Column(name = "session_id", nullable = false)
    private UUID sessionId;

    @Column(name = "organizer_id", nullable = false)
    private UUID organizerId;

    @Column(name = "experience_title", length = 200)
    private String experienceTitle;

    @Column(name = "session_label", length = 200)
    private String sessionLabel;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
