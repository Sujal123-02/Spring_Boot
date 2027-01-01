package com.jetbrains.booking.DTO.request;

import com.jetbrains.booking.entity.BookingCoGuest;
import com.jetbrains.booking.enums.IntroductionPreference;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateBookingRequest {

    @NotNull(message = "Session ID is required")
    private UUID sessionId;

    @NotNull(message = "User ID is required")
    private UUID userId;

    private String seatNumber;

    private IntroductionPreference introductionPreference;

    @Size(max = 30)
    private String emergencyContact;

    @Size(max = 250)
    private String specialNote;

    private UUID waitlistId;

    @Min(value = 1, message = "At least 1 ticket is required")
    private Integer guestCount;

    private List<@Valid BookingCoGuest> coGuests;


    private BigDecimal amount;
}
