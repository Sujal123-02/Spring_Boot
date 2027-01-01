package com.jetbrains.booking.entity;

import com.jetbrains.booking.enums.BookingStatus;
import com.jetbrains.booking.enums.IntroductionPreference;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "bookings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "booking_id")
    private UUID bookingId;

    @NotNull(message = "Session ID is mandatory")
    @Column(name = "session_id")
    private UUID sessionId;

    @NotNull(message = "User ID is mandatory")
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "payment_id")
    private UUID paymentId;

    @NotNull(message = "Booking status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "booking_status")
    private BookingStatus bookingStatus = BookingStatus.PENDING;

    @Column(name = "seat_number")
    private String seatNumber;

    @Builder.Default
    @Column(name = "guest_count", nullable = false)
    private Integer guestCount = 1;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "booking_co_guests", joinColumns = @JoinColumn(name = "booking_id"))
    @Builder.Default
    private List<BookingCoGuest> coGuests = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(name="introduction_preference")
    private IntroductionPreference introductionPreference;

    @Column(name = "emergency_contact", length = 30)
    private String emergencyContact;

    @Column(name = "special_note", length = 250)
    private String specialNote;

    @Column(name = "price_per_person", precision = 12, scale = 2)
    private BigDecimal pricePerPerson;

    @CreationTimestamp
    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "booked_at")
    private Instant bookedAt;

    @Column(name = "expire_at")
    private Instant expireAt;

    @Column(name = "cancel_at")
    private Instant cancelAt;

    @Column(name = "amount")
    private BigDecimal amount;

    @OneToOne(mappedBy = "booking", cascade = CascadeType.ALL)
    private CheckIn checkIn;
}
