package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.CheckInRequest;
import com.jetbrains.booking.DTO.response.CheckInResponse;

import java.util.List;
import java.util.UUID;

public interface CheckInService {
    CheckInResponse markCheckIn(CheckInRequest request);

    CheckInResponse getCheckInByBookingId(UUID bookingId);

    List<CheckInResponse> getAllCheckIns();
}
