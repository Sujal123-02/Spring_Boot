package com.jetbrains.booking.Mapper;

import com.jetbrains.booking.DTO.response.CheckInResponse;
import com.jetbrains.booking.entity.CheckIn;
import org.springframework.stereotype.Component;

@Component
public class CheckInMapper {

    public CheckInResponse toResponse(CheckIn checkIn) {
        return CheckInResponse.builder()
                .checkInId(checkIn.getCheckInId())
                .bookingId(checkIn.getBooking().getBookingId())
                .checkInTime(checkIn.getCheckInTime())
                .attendanceStatus(checkIn.getAttendanceStatus().name())
                .build();
    }
}
