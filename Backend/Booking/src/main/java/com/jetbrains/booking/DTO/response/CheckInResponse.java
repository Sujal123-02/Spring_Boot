package com.jetbrains.booking.DTO.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CheckInResponse {

    private UUID checkInId;
    private UUID bookingId;
    private Instant checkInTime;
    private String attendanceStatus;
}
