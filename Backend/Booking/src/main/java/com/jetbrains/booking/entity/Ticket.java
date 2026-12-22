package com.jetbrains.booking.entity;

import com.jetbrains.booking.enums.TicketStatus;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "tickets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "ticket_id", nullable = false, updatable = false)
    private UUID ticketId;

    @NotNull(message = "Booking ID is mandatory")
    @Column(name = "booking_id", nullable = false, unique = true)
    private UUID bookingId;

    @Column(name = "activity_id")
    private UUID activityId;

    @Column(name = "organizer_id")
    private UUID organizerId;

    @NotNull(message = "User ID is mandatory")
    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @NotBlank(message = "QR token is mandatory")
    @Column(name = "qr_token", nullable = false, unique = true, length = 128)
    private String qrToken;

    @NotBlank(message = "Pass code is mandatory")
    @Column(name = "pass_code", nullable = false, unique = true, length = 20)
    private String passCode;

    @NotNull(message = "Ticket status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "ticket_status", nullable = false, length = 20)
    private TicketStatus ticketStatus = TicketStatus.VALID;

    @NotNull
    @Column(name = "issued_at", nullable = false, updatable = false)
    private LocalDateTime issuedAt;

    @Column(name = "checked_in_at")
    private LocalDateTime checkedInAt;

    @PrePersist
    public void onCreate() {
        if (this.issuedAt == null) {
            this.issuedAt = LocalDateTime.now();
        }
        if (this.ticketStatus == null) {
            this.ticketStatus = TicketStatus.VALID;
        }
    }
}
