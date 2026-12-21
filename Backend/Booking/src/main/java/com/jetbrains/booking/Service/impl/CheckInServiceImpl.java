package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.request.CheckInRequest;
import com.jetbrains.booking.DTO.response.CheckInResponse;
import com.jetbrains.booking.Exception.BookingNotFoundException;
import com.jetbrains.booking.Exception.CheckInNotFoundException;
import com.jetbrains.booking.Mapper.CheckInMapper;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Repository.CheckInRepository;
import com.jetbrains.booking.Service.CheckInService;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.entity.CheckIn;
import com.jetbrains.booking.enums.AttendanceStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class CheckInServiceImpl implements CheckInService {

    private final CheckInRepository checkInRepository;
    private final BookingRepository bookingRepository;
    private final CheckInMapper checkInMapper;

    @Override
    public CheckInResponse markCheckIn(CheckInRequest request) {
        log.info("Marking check-in for booking: {}", request.getBookingId());

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new BookingNotFoundException(request.getBookingId()));

        CheckIn checkIn = checkInRepository.findByBookingBookingId(request.getBookingId())
                .orElse(CheckIn.builder().booking(booking).build());

        AttendanceStatus status = request.getAttendanceStatus() != null
                ? request.getAttendanceStatus()
                : AttendanceStatus.CHECKED_IN;

        checkIn.setAttendanceStatus(status);
        checkIn.setCheckInTime(Instant.now());

        CheckIn saved = checkInRepository.save(checkIn);
        return checkInMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public CheckInResponse getCheckInByBookingId(UUID bookingId) {
        log.info("Getting check-in for booking: {}", bookingId);
        CheckIn checkIn = checkInRepository.findByBookingBookingId(bookingId)
                .orElseThrow(() -> new CheckInNotFoundException(bookingId));
        return checkInMapper.toResponse(checkIn);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CheckInResponse> getAllCheckIns() {
        log.info("Getting all check-ins");
        return checkInRepository.findAll()
                .stream()
                .map(checkInMapper::toResponse)
                .collect(Collectors.toList());
    }
}
