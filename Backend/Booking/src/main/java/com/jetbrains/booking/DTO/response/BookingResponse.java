package com.jetbrains.booking.DTO.response;

import com.jetbrains.booking.entity.BookingCoGuest;
import com.jetbrains.booking.enums.IntroductionPreference;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingResponse {

    private UUID bookingId;
    private UUID sessionId;
    private UUID userId;
    private UUID paymentId;
    private String bookingStatus;
    private IntroductionPreference introductionPreference;
    private BigDecimal pricePerPerson;
    private String seatNumber;
    private Integer guestCount;
    private List<BookingCoGuest> coGuests;
    private BigDecimal amount;
    private Instant createdAt;
    private Instant bookedAt;
    private Instant expireAt;
    private Instant cancelAt;
}
