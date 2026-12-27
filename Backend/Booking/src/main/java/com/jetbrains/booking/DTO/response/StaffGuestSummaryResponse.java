package com.jetbrains.booking.DTO.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class StaffGuestSummaryResponse {
    private UUID bookingId;
    private UUID userId;
    private String guestName;
    private String seatNumber;
    private String bookingStatus;
    private boolean checkedIn;
    private Instant checkInTime;
}
