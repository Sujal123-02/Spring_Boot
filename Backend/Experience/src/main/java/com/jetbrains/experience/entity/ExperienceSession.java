package com.jetbrains.experience.entity;

import com.jetbrains.experience.enums.SessionStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "experience_sessions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExperienceSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "session_id")
    private UUID sessionId;

    @NotNull(message = "Experience ID is mandatory")
    @Column(name = "experience_id")
    private UUID experienceId;

    @NotNull(message = "Start date and time is mandatory")
    @Column(name = "start_date_time")
    private LocalDateTime startDateTime;

    @NotNull(message = "End date and time is mandatory")
    @Column(name = "end_date_time")
    private LocalDateTime endDateTime;

    @NotNull(message = "Capacity is mandatory")
    @Column(name = "capacity")
    private Integer capacity;

    @NotNull(message = "Available seats is mandatory")
    @Column(name = "available_seats")
    private Integer availableSeats;

    @NotNull(message = "Price is mandatory")
    @Column(name = "price")
    private BigDecimal price;

    @NotNull(message = "Session status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "status")
    private SessionStatus status = SessionStatus.OPEN;
}
