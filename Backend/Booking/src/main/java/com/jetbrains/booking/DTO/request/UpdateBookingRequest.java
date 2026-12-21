package com.jetbrains.booking.DTO.request;

import com.jetbrains.booking.enums.BookingStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateBookingRequest {

    private BookingStatus bookingStatus;

    private UUID paymentId;

    private String seatNumber;
}
