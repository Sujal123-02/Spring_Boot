package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.request.CreateBookingRequest;
import com.jetbrains.booking.DTO.request.UpdateBookingRequest;
import com.jetbrains.booking.DTO.response.BookingResponse;
import com.jetbrains.booking.Exception.BookingNotFoundException;
import com.jetbrains.booking.Mapper.BookingMapper;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Service.BookingService;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.entity.BookingCoGuest;
import com.jetbrains.booking.enums.BookingStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.jetbrains.booking.DTO.external.ExperienceDto;
import com.jetbrains.booking.DTO.external.MembershipCheckDto;
import com.jetbrains.booking.DTO.external.PaymentRequestDto;
import com.jetbrains.booking.DTO.external.PaymentResponseDto;
import com.jetbrains.booking.DTO.external.RefundRequestDto;
import com.jetbrains.booking.DTO.external.SessionDto;
import com.jetbrains.booking.Exception.MembershipRequiredException;
import com.jetbrains.booking.client.CommunityAccessClient;
import com.jetbrains.booking.client.ExperienceSessionClient;
import com.jetbrains.booking.client.IdentityUserClient;
import com.jetbrains.booking.client.PaymentClient;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final BookingMapper bookingMapper;
    private final ExperienceSessionClient experienceSessionClient;
    private final IdentityUserClient identityUserClient;
    private final PaymentClient paymentClient;
    private final CommunityAccessClient communityAccessClient;

    @Override
    public BookingResponse createBooking(CreateBookingRequest request) {
        log.info("Creating booking for session: {} and user: {}", request.getSessionId(), request.getUserId());

        identityUserClient.getUserById(request.getUserId());
        SessionDto session = experienceSessionClient.getSessionById(request.getSessionId());

        int ticketCount = (request.getGuestCount() != null && request.getGuestCount() > 0)
                ? request.getGuestCount()
                : 1;

        // Clean & validate RedBus-style co-traveller count against ticket count (primary user = 1)
        List<BookingCoGuest> cleanCoGuests = new ArrayList<>();
        if (request.getCoGuests() != null && !request.getCoGuests().isEmpty()) {
            if (ticketCount == 1) {
                throw new IllegalArgumentException(
                        "Co-travellers can only be added when booking more than 1 ticket."
                );
            }
            for (BookingCoGuest cg : request.getCoGuests()) {
                if (cg == null || cg.getFullName() == null || cg.getFullName().isBlank()) {
                    continue;
                }
                cleanCoGuests.add(BookingCoGuest.builder()
                        .fullName(cg.getFullName().trim())
                        .age(cg.getAge())
                        .mobileNumber(cg.getMobileNumber() != null && !cg.getMobileNumber().isBlank()
                                ? cg.getMobileNumber().trim()
                                : null)
                        .relationshipType(cg.getRelationshipType() != null && !cg.getRelationshipType().isBlank()
                                ? cg.getRelationshipType().trim().toUpperCase()
                                : null)
                        .build());
            }
            if (cleanCoGuests.size() > ticketCount - 1) {
                throw new IllegalArgumentException(
                        "You can add at most " + (ticketCount - 1)
                                + " co-traveller(s) for " + ticketCount + " ticket(s)."
                );
            }
        }

        if (!"OPEN".equalsIgnoreCase(session.getStatus())
                || session.getAvailableSeats() == null
                || session.getAvailableSeats() < ticketCount) {
            throw new IllegalStateException(
                    "Session is not open or does not have " + ticketCount + " available seat(s)."
            );
        }

        // Enforce exclusive Members-Only booking gate via Experience + CommunityService
        if (session.getExperienceId() != null) {
            ExperienceDto experience = experienceSessionClient.getExperienceById(session.getExperienceId());
            if (experience != null && "MEMBERS".equalsIgnoreCase(experience.getVisibility())) {
                MembershipCheckDto check = communityAccessClient.checkMembership(
                        experience.getTitle(),
                        request.getUserId());
                if (check == null || !Boolean.TRUE.equals(check.getIsMember())) {
                    String clubLabel = (check != null && check.getClubName() != null)
                            ? check.getClubName()
                            : "this club";
                    throw new MembershipRequiredException(
                            "This session is exclusive to members of " + clubLabel
                                    + ". Join the club on Community to unlock booking.");
                }
            }
        }

        // Atomically reserve all requested seats in ExperienceService (9005)
        experienceSessionClient.reserveSeats(request.getSessionId(), ticketCount);

        Booking saved;
        PaymentResponseDto payment;
        try {
            Booking booking = Booking.builder()
                    .sessionId(request.getSessionId())
                    .userId(request.getUserId())
                    .seatNumber(request.getSeatNumber())
                    .guestCount(ticketCount)
                    .coGuests(cleanCoGuests)
                    .amount(request.getAmount())
                    .bookingStatus(BookingStatus.PENDING)
                    .expireAt(Instant.now().plus(Duration.ofMinutes(5)))
                    .build();

            saved = bookingRepository.save(booking);

            // Initiate payment record in PaymentService (9006)
            payment = paymentClient.createPayment(
                    PaymentRequestDto.builder()
                            .bookingId(saved.getBookingId())
                            .amount(saved.getAmount())
                            .provider("RAZORPAY")
                            .build()
            );
        } catch (RuntimeException ex) {
            try {
                experienceSessionClient.releaseSeats(request.getSessionId(), ticketCount);
            } catch (Exception releaseEx) {
                log.error("Failed to release {} seat(s) for session {} after booking error", ticketCount, request.getSessionId(), releaseEx);
            }
            throw ex;
        }

        saved.setPaymentId(payment.getPaymentId());
        saved = bookingRepository.save(saved);

        return bookingMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponse getBookingById(UUID bookingId) {
        log.info("Getting booking: {}", bookingId);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));
        return bookingMapper.toResponse(booking);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings() {
        log.info("Getting all bookings");
        return bookingRepository.findAll()
                .stream()
                .map(bookingMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingsByUserId(UUID userId) {
        log.info("Getting bookings for user: {}", userId);
        return bookingRepository.findByUserId(userId)
                .stream()
                .map(bookingMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getBookingsBySessionId(UUID sessionId) {
        log.info("Getting bookings for session: {}", sessionId);
        return bookingRepository.findBySessionId(sessionId)
                .stream()
                .map(bookingMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public BookingResponse updateBooking(UUID bookingId, UpdateBookingRequest request) {
        log.info("Updating booking: {}", bookingId);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        if (request.getBookingStatus() != null) {
            booking.setBookingStatus(request.getBookingStatus());
            if (request.getBookingStatus() == BookingStatus.CONFIRMED && booking.getBookedAt() == null) {
                booking.setBookedAt(Instant.now());
                booking.setExpireAt(null);
            }
        }
        if (request.getPaymentId() != null) {
            booking.setPaymentId(request.getPaymentId());
        }
        if (request.getSeatNumber() != null) {
            booking.setSeatNumber(request.getSeatNumber());
        }

        Booking updated = bookingRepository.save(booking);
        return bookingMapper.toResponse(updated);
    }

    @Override
    public void cancelBooking(UUID bookingId) {
        log.info("Cancelling booking: {}", bookingId);
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("This booking has already been cancelled.");
        }

        if (booking.getBookingStatus() == BookingStatus.CONFIRMED && booking.getSessionId() != null) {
            try {
                SessionDto session = experienceSessionClient.getSessionById(booking.getSessionId());
                if (session != null && session.getStartDateTime() != null
                        && LocalDateTime.now().plusHours(24).isAfter(session.getStartDateTime())) {
                    throw new IllegalStateException("Refunds are only allowed up to 24 hours before the session starts.");
                }
            } catch (IllegalStateException ex) {
                throw ex;
            } catch (Exception ex) {
                log.warn("Could not verify session start time for 24h refund check: {}", ex.getMessage());
            }
        }

        if (booking.getPaymentId() != null) {
            paymentClient.requestRefund(
                    booking.getPaymentId(),
                    new RefundRequestDto(booking.getAmount(), "Cancelled by user"));
        }

        booking.setBookingStatus(BookingStatus.CANCELLED);
        booking.setCancelAt(Instant.now());
        booking.setExpireAt(null);
        bookingRepository.save(booking);

        int seatsToRelease = (booking.getGuestCount() != null && booking.getGuestCount() > 0)
                ? booking.getGuestCount()
                : 1;
        experienceSessionClient.releaseSeats(booking.getSessionId(), seatsToRelease);
    }

}
