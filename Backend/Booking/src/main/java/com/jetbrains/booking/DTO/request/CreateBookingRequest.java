package com.jetbrains.booking.DTO.request;

import com.jetbrains.booking.entity.BookingCoGuest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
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

    @Min(value = 1, message = "At least 1 ticket is required")
    private Integer guestCount;

    private List<@Valid BookingCoGuest> coGuests;

    @NotNull(message = "Amount is required")
    private BigDecimal amount;
}
