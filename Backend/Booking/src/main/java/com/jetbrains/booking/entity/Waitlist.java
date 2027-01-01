package com.jetbrains.booking.entity;

import com.jetbrains.booking.enums.WaitlistStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "waitlists")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Waitlist {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "waitlist_id")
    private UUID waitlistId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private WaitlistStatus status=WaitlistStatus.WAITING;

    @Column(name = "offered_at")
    private Instant offeredAt;

    @Column(name = "offer_expires_at")
    private Instant offerExpiresAt;

    @Column(name = "booking_id")
    private UUID bookingId;

    @Column(name="active_key",unique = true,length=80)
    private String activeKey;


    @NotNull(message = "Session ID is mandatory")
    @Column(name = "session_id")
    private UUID sessionId;

    @NotNull(message = "User ID is mandatory")
    @Column(name = "user_id")
    private UUID userId;



    @CreationTimestamp
    @Column(name = "created_at")
    private Instant createdAt;
}
