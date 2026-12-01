package com.jetbrains.experience.entity;

import com.jetbrains.experience.enums.SessionBookingStatus;
import com.jetbrains.experience.enums.SessionStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "experience_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ExperienceSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "session_id")
    private UUID sessionId;

    @NotNull(message = "Experience is mandatory")
    @ManyToOne
    @JoinColumn(name = "experience_id")
    private Experience experience;

    @NotNull(message = "Venue is mandatory")
    @ManyToOne
    @JoinColumn(name = "venue_id")
    private Venue venue;

    @NotNull(message = "Start time is mandatory")
    @Column(name = "start_time")
    private Instant startTime;

    @NotNull(message = "End time is mandatory")
    @Column(name = "end_time")
    private Instant endTime;

    @NotNull(message = "Registration deadline is mandatory")
    @Column(name = "registration_deadline")
    private Instant registrationDeadline;

    @NotNull(message = "Minimum attendees is mandatory")
    @Column(name = "minimum_attendees")
    private Integer minimumAttendees;

    @NotNull(message = "Maximum attendees is mandatory")
    @Column(name = "maximum_attendees")
    private Integer maximumAttendees;

    @NotNull(message = "Registered count is mandatory")
    @Column(name = "registered_count")
    private Integer registeredCount = 0;

    @NotNull
    @Column(name = "waitlist_enabled")
    private Boolean waitlistEnabled = false;

    @NotNull(message = "Booking status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "booking_status")
    private SessionBookingStatus bookingStatus = SessionBookingStatus.OPEN;

    @NotNull(message = "Session status is required")
    @Enumerated(EnumType.STRING)
    @Column(name = "session_status")
    private SessionStatus sessionStatus = SessionStatus.OPEN;
}
