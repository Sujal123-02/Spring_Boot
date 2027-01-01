package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.request.CreateBookingRequest;
import com.jetbrains.booking.DTO.request.UpdateBookingRequest;
import com.jetbrains.booking.DTO.response.BookingResponse;
import com.jetbrains.booking.DTO.response.SessionInsightsResponse;
import com.jetbrains.booking.Exception.BookingNotFoundException;
import com.jetbrains.booking.Mapper.BookingMapper;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Service.BookingService;
import com.jetbrains.booking.Service.TicketService;
import com.jetbrains.booking.Service.WaitlistService;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.entity.BookingCoGuest;
import com.jetbrains.booking.entity.Waitlist;
import com.jetbrains.booking.enums.BookingStatus;
import com.jetbrains.booking.enums.WaitlistStatus;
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

import java.math.BigDecimal;
import java.math.RoundingMode;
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
    private final WaitlistService waitlistService;
    private final TicketService ticketService;

    @Override
    public BookingResponse createBooking(CreateBookingRequest request) {
        log.info("Creating booking for session: {} and user: {}", request.getSessionId(), request.getUserId());

        identityUserClient.getUserById(request.getUserId());
        SessionDto session = experienceSessionClient.getSessionById(request.getSessionId());

        int ticketCount = (request.getGuestCount() != null && request.getGuestCount() > 0)
                ? request.getGuestCount()
                : 1;

        List<BookingCoGuest> cleanCoGuests = new ArrayList<>();
        if (request.getCoGuests() != null && !request.getCoGuests().isEmpty()) {
            if (ticketCount == 1) {
                throw new IllegalArgumentException(
                        "Co-travellers can only be added when booking more than 1 ticket.");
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
                                + " co-traveller(s) for " + ticketCount + " ticket(s).");
            }
        }

        if (!"OPEN".equalsIgnoreCase(session.getStatus())
                || session.getAvailableSeats() == null
                || session.getAvailableSeats() < ticketCount) {
            throw new IllegalStateException(
                    "Session is not open or does not have " + ticketCount + " available seat(s).");
        }

        if (session.getPrice() == null || session.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalStateException("Session price is missing.");
        }

        BigDecimal pricePerPerson = session.getPrice();
        BigDecimal subtotal = pricePerPerson.multiply(BigDecimal.valueOf(ticketCount));
        BigDecimal platformFee = BigDecimal.valueOf(49);
        BigDecimal gst = subtotal.multiply(new BigDecimal("0.18")).setScale(0, RoundingMode.HALF_UP);
        BigDecimal authoritativeAmount = subtotal.add(platformFee).add(gst);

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

        Waitlist priorityOffer = waitlistService.validateBookingAccess(request.getSessionId(), request.getUserId());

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
                    .introductionPreference(request.getIntroductionPreference())
                    .emergencyContact(request.getEmergencyContact() != null && !request.getEmergencyContact().isBlank()
                            ? request.getEmergencyContact().trim()
                            : null)
                    .specialNote(request.getSpecialNote() != null && !request.getSpecialNote().isBlank()
                            ? request.getSpecialNote().trim()
                            : null)
                    .pricePerPerson(pricePerPerson)
                    .amount(authoritativeAmount)
                    .bookingStatus(BookingStatus.PENDING)
                    .expireAt(Instant.now().plus(Duration.ofMinutes(5)))
                    .build();

            saved = bookingRepository.save(booking);

            payment = paymentClient.createPayment(
                    PaymentRequestDto.builder()
                            .bookingId(saved.getBookingId())
                            .amount(saved.getAmount())
                            .provider("RAZORPAY")
                            .build());
        } catch (RuntimeException ex) {
            try {
                experienceSessionClient.releaseSeats(request.getSessionId(), ticketCount);
            } catch (Exception releaseEx) {
                log.error("Failed to release {} seat(s) for session {} after booking error", ticketCount,
                        request.getSessionId(), releaseEx);
            }
            throw ex;
        }

        saved.setPaymentId(payment.getPaymentId());
        saved = bookingRepository.save(saved);

        if (priorityOffer != null) {
            priorityOffer.setStatus(WaitlistStatus.ACCEPTED);
            priorityOffer.setBookingId(saved.getBookingId());
            priorityOffer.setActiveKey(null);
        }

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
        Booking booking = bookingRepository.lockByID(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        if (request.getBookingStatus() != null) {
            if (request.getBookingStatus() == BookingStatus.CONFIRMED) {
                PaymentResponseDto payment = paymentClient.getPaymentByBookingId(bookingId);
                if (payment == null
                        || !"SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())
                        || !bookingId.equals(payment.getBookingId())
                        || booking.getPaymentId() == null
                        || !booking.getPaymentId().equals(payment.getPaymentId())
                        || (request.getPaymentId() != null && !request.getPaymentId().equals(payment.getPaymentId()))
                        || payment.getAmount() == null
                        || booking.getAmount() == null
                        || booking.getAmount().compareTo(payment.getAmount()) != 0) {
                    throw new IllegalStateException("Payment verification failed for this booking.");
                }
                if (booking.getBookedAt() == null) {
                    booking.setBookedAt(Instant.now());
                    booking.setExpireAt(null);
                }
            }
            booking.setBookingStatus(request.getBookingStatus());
        }
        if (request.getPaymentId() != null) {
            booking.setPaymentId(request.getPaymentId());
        }
        if (request.getSeatNumber() != null) {
            booking.setSeatNumber(request.getSeatNumber());
        }

        Booking updated = bookingRepository.save(booking);
        if (updated.getBookingStatus() == BookingStatus.CONFIRMED) {
            ticketService.generateTicketForConfirmedBooking(updated);
        }
        return bookingMapper.toResponse(updated);
    }

    @Override
    public void cancelBooking(UUID bookingId) {
        cancelBookingPasses(bookingId, 0);
    }

    @Override
    public BookingResponse cancelBookingPasses(UUID bookingId, int cancelCount) {
        log.info("Cancelling booking: {} (cancelCount={})", bookingId, cancelCount);
        Booking booking = bookingRepository.lockByID(bookingId)
                .orElseThrow(() -> new BookingNotFoundException(bookingId));

        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new IllegalStateException("This booking has already been cancelled.");
        }

        boolean wasConfirmed = booking.getBookingStatus() == BookingStatus.CONFIRMED;
        if (wasConfirmed && booking.getSessionId() != null) {
            SessionDto session;
            try {
                session = experienceSessionClient.getSessionById(booking.getSessionId());
            } catch (Exception ex) {
                throw new IllegalStateException("Could not verify session start time for cancellation. Please try again.");
            }
            if (session != null && session.getStartDateTime() != null
                    && LocalDateTime.now().plusHours(24).isAfter(session.getStartDateTime())) {
                throw new IllegalStateException("Refunds are only allowed up to 24 hours before the session starts.");
            }
        }

        int currentGuests = (booking.getGuestCount() != null && booking.getGuestCount() > 0)
                ? booking.getGuestCount()
                : 1;
        int seatsToCancel = (cancelCount <= 0 || cancelCount >= currentGuests)
                ? currentGuests
                : cancelCount;
        boolean isFullCancel = seatsToCancel >= currentGuests;

        BigDecimal totalAmount = booking.getAmount() != null ? booking.getAmount() : BigDecimal.ZERO;
        BigDecimal refundAmount = isFullCancel
                ? totalAmount
                : totalAmount.divide(BigDecimal.valueOf(currentGuests), 2, RoundingMode.HALF_UP)
                        .multiply(BigDecimal.valueOf(seatsToCancel));

        if (wasConfirmed && booking.getPaymentId() != null && refundAmount.compareTo(BigDecimal.ZERO) > 0) {
            String reason = isFullCancel
                    ? "Cancelled by user"
                    : "Partial cancellation (" + seatsToCancel + " of " + currentGuests + " passes)";
            paymentClient.requestRefund(
                    booking.getPaymentId(),
                    new RefundRequestDto(refundAmount, reason));
        }

        if (isFullCancel) {
            booking.setBookingStatus(BookingStatus.CANCELLED);
            booking.setCancelAt(Instant.now());
            booking.setExpireAt(null);
        } else {
            int remainingGuests = currentGuests - seatsToCancel;
            booking.setGuestCount(remainingGuests);
            booking.setAmount(totalAmount.subtract(refundAmount).max(BigDecimal.ZERO));
            int maxCoGuests = Math.max(0, remainingGuests - 1);
            if (booking.getCoGuests() != null && booking.getCoGuests().size() > maxCoGuests) {
                booking.getCoGuests().subList(maxCoGuests, booking.getCoGuests().size()).clear();
            }
        }

        Booking saved = bookingRepository.save(booking);
        experienceSessionClient.releaseSeats(booking.getSessionId(), seatsToCancel);

        // Immediately notify the first person on the waitlist instead of waiting for the scheduler tick
        try {
            waitlistService.processWaitlist(booking.getSessionId());
        } catch (Exception ex) {
            log.warn("Immediate waitlist promotion after cancel failed for session {}: {}",
                    booking.getSessionId(), ex.getMessage());
        }

        return bookingMapper.toResponse(saved);
    }

    @Override
    public List<UUID> getExpiredBookingIds(Instant now) {
        List<Booking> expiredBookings = bookingRepository.findByBookingStatusAndExpireAtBefore(BookingStatus.PENDING,
                now);
        return expiredBookings.stream().map(Booking::getBookingId).toList();
    }

    @Override
    public void expirePending(UUID bookingId) {
        Booking booking = getLockedBooking(bookingId);

        if (booking.getBookingStatus() != BookingStatus.PENDING) {
            return;
        }

        if (booking.getExpireAt() == null || booking.getExpireAt().isAfter(Instant.now())) {
            return;
        }

        // Verify payment status before releasing seats so paid bookings aren't dropped
        if (booking.getPaymentId() != null) {
            PaymentResponseDto payment = paymentClient.getPaymentByBookingId(bookingId);
            if (payment == null
                    || !bookingId.equals(payment.getBookingId())
                    || !booking.getPaymentId().equals(payment.getPaymentId())
                    || payment.getAmount() == null
                    || booking.getAmount().compareTo(payment.getAmount()) != 0) {
                throw new IllegalStateException("Payment information could not be verified");
            }

            if ("SUCCESS".equalsIgnoreCase(payment.getPaymentStatus())) {
                log.warn("Booking {} has a successful payment and requires reconciliation.", bookingId);
                return;
            }
        }

        int seatCount = (booking.getGuestCount() != null && booking.getGuestCount() > 0)
                ? booking.getGuestCount()
                : 1;

        booking.setBookingStatus(BookingStatus.EXPIRED);
        experienceSessionClient.releaseSeats(booking.getSessionId(), seatCount);
        log.info("Booking {} expired. Released {} seat(s).", bookingId, seatCount);
    }

    @Override
    @Transactional(readOnly = true)
    public SessionInsightsResponse getSessionInsights(UUID sessionId) {
        return bookingRepository.insights(sessionId);
    }

    @Override
    public Booking getLockedBooking(UUID bookingId) {
        return bookingRepository.lockByID(bookingId)

                .orElseThrow(

                        () -> new BookingNotFoundException(
                                bookingId));
    }

}
