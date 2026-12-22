package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.external.ExperienceDto;
import com.jetbrains.booking.DTO.external.SessionDto;
import com.jetbrains.booking.DTO.request.CheckInRequest;
import com.jetbrains.booking.DTO.request.TicketVerifyRequest;
import com.jetbrains.booking.DTO.response.TicketResponse;
import com.jetbrains.booking.DTO.response.TicketVerifyResponse;
import com.jetbrains.booking.Exception.BookingNotFoundException;
import com.jetbrains.booking.Exception.TicketNotFoundException;
import com.jetbrains.booking.Exception.UnauthorizedCheckInException;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Repository.TicketRepository;
import com.jetbrains.booking.Service.CheckInService;
import com.jetbrains.booking.Service.QRCodeService;
import com.jetbrains.booking.Service.TicketService;
import com.jetbrains.booking.client.ExperienceSessionClient;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.entity.Ticket;
import com.jetbrains.booking.enums.AttendanceStatus;
import com.jetbrains.booking.enums.BookingStatus;
import com.jetbrains.booking.enums.TicketStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class TicketServiceImpl implements TicketService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int QR_IMAGE_SIZE = 320;

    private final TicketRepository ticketRepository;
    private final BookingRepository bookingRepository;
    private final ExperienceSessionClient experienceSessionClient;
    private final QRCodeService qrCodeService;
    private final CheckInService checkInService;

    @Override
    public TicketResponse generateTicketForConfirmedBooking(Booking booking) {
        if (booking == null || booking.getBookingId() == null) {
            throw new IllegalArgumentException("Booking is required to generate a ticket");
        }
        if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Ticket can only be generated for CONFIRMED bookings");
        }

        Optional<Ticket> existing = ticketRepository.findByBookingId(booking.getBookingId());
        if (existing.isPresent()) {
            log.info("Returning existing ticket for booking {}", booking.getBookingId());
            return toResponse(existing.get());
        }

        UUID activityId = null;
        UUID organizerId = null;
        try {
            SessionDto session = experienceSessionClient.getSessionById(booking.getSessionId());
            if (session != null && session.getExperienceId() != null) {
                activityId = session.getExperienceId();
                ExperienceDto experience = experienceSessionClient.getExperienceById(activityId);
                if (experience != null) {
                    organizerId = experience.getOrganizerId();
                }
            }
        } catch (Exception ex) {
            log.warn("Could not resolve activity/organizer for booking {}: {}", booking.getBookingId(), ex.getMessage());
        }

        Ticket ticket = Ticket.builder()
                .bookingId(booking.getBookingId())
                .activityId(activityId)
                .organizerId(organizerId)
                .userId(booking.getUserId())
                .qrToken(generateSecureToken())
                .passCode(generatePassCode(booking.getBookingId()))
                .ticketStatus(TicketStatus.VALID)
                .issuedAt(LocalDateTime.now())
                .build();

        Ticket saved = ticketRepository.save(ticket);
        log.info("Generated digital ticket {} for booking {}", saved.getTicketId(), booking.getBookingId());
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketResponse getTicketByBookingId(UUID bookingId) {
        Ticket ticket = ticketRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new TicketNotFoundException("Digital ticket not found for booking: " + bookingId));
        return toResponse(ticket);
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] getQrImageByBookingId(UUID bookingId) {
        Ticket ticket = ticketRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new TicketNotFoundException("Digital ticket not found for booking: " + bookingId));
        // Encode only the opaque random qrToken — no PII or payment details
        return qrCodeService.generateQrCodePng(ticket.getQrToken(), QR_IMAGE_SIZE, QR_IMAGE_SIZE);
    }

    @Override
    @Transactional(readOnly = true)
    public TicketVerifyResponse verifyTicket(TicketVerifyRequest request) {
        String code = resolveVerificationCode(request);
        Ticket ticket = ticketRepository.findByQrTokenOrPassCodeIgnoreCase(code, code)
                .orElseThrow(() -> new TicketNotFoundException("Invalid QR code or pass code: ticket not found"));

        Booking booking = bookingRepository.findById(ticket.getBookingId())
                .orElseThrow(() -> new BookingNotFoundException(ticket.getBookingId()));

        enforceOrganizerAuthorization(ticket, request.getOrganizerId());

        if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {
            return buildVerifyResponse(false, "Booking is not confirmed (" + booking.getBookingStatus() + ")", ticket, booking);
        }
        if (ticket.getTicketStatus() == TicketStatus.USED) {
            return buildVerifyResponse(false, "Ticket has already been used", ticket, booking);
        }
        if (ticket.getTicketStatus() != TicketStatus.VALID) {
            return buildVerifyResponse(false, "Ticket is not valid (" + ticket.getTicketStatus() + ")", ticket, booking);
        }

        return buildVerifyResponse(true, "Ticket is valid for entry", ticket, booking);
    }

    @Override
    public TicketVerifyResponse checkInTicket(TicketVerifyRequest request) {
        String code = resolveVerificationCode(request);
        Ticket ticket = ticketRepository.findByQrTokenOrPassCodeIgnoreCase(code, code)
                .orElseThrow(() -> new TicketNotFoundException("Invalid QR code or pass code: ticket not found"));

        Booking booking = bookingRepository.findById(ticket.getBookingId())
                .orElseThrow(() -> new BookingNotFoundException(ticket.getBookingId()));

        enforceOrganizerAuthorization(ticket, request.getOrganizerId());

        if (booking.getBookingStatus() != BookingStatus.CONFIRMED) {
            throw new IllegalStateException("Cannot check in: booking status is " + booking.getBookingStatus());
        }
        if (ticket.getTicketStatus() == TicketStatus.CANCELLED) {
            throw new IllegalStateException("Ticket has been cancelled");
        }
        if (ticket.getTicketStatus() == TicketStatus.USED) {
            throw new IllegalStateException("Ticket has already been used at " + ticket.getCheckedInAt());
        }

        LocalDateTime now = LocalDateTime.now();
        int updatedRows = ticketRepository.markTicketUsedIfValid(code, now);
        if (updatedRows == 0) {
            throw new IllegalStateException("Ticket has already been used or is no longer valid");
        }

        ticket.setTicketStatus(TicketStatus.USED);
        ticket.setCheckedInAt(now);

        checkInService.markCheckIn(CheckInRequest.builder()
                .bookingId(booking.getBookingId())
                .attendanceStatus(AttendanceStatus.CHECKED_IN)
                .build());

        log.info("Ticket {} checked in for booking {}", ticket.getTicketId(), booking.getBookingId());
        return buildVerifyResponse(true, "Check-in successful", ticket, booking);
    }

    @Override
    public void cancelTicketByBookingId(UUID bookingId) {
        ticketRepository.findByBookingId(bookingId).ifPresent(ticket -> {
            if (ticket.getTicketStatus() == TicketStatus.VALID) {
                ticket.setTicketStatus(TicketStatus.CANCELLED);
                ticketRepository.save(ticket);
            }
        });
    }

    private void enforceOrganizerAuthorization(Ticket ticket, UUID requestOrganizerId) {
        if (ticket.getOrganizerId() != null
                && requestOrganizerId != null
                && !ticket.getOrganizerId().equals(requestOrganizerId)) {
            throw new UnauthorizedCheckInException("Organizer is not authorized to check in participants for this activity");
        }
    }

    private String resolveVerificationCode(TicketVerifyRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Either qrToken or passCode is required");
        }
        if (request.getQrToken() != null && !request.getQrToken().isBlank()) {
            return request.getQrToken().trim();
        }
        if (request.getPassCode() != null && !request.getPassCode().isBlank()) {
            return request.getPassCode().trim();
        }
        throw new IllegalArgumentException("Either qrToken or passCode is required");
    }

    private String generatePassCode(UUID bookingId) {
        String shortId = bookingId.toString().replace("-", "").substring(0, 6).toUpperCase();
        String candidate = "WKD-" + shortId;
        if (ticketRepository.findByPassCodeIgnoreCase(candidate).isEmpty()) {
            return candidate;
        }
        return "WKD-" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
    }

    private String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private TicketResponse toResponse(Ticket ticket) {
        return TicketResponse.builder()
                .ticketId(ticket.getTicketId())
                .bookingId(ticket.getBookingId())
                .activityId(ticket.getActivityId())
                .userId(ticket.getUserId())
                .qrToken(ticket.getQrToken())
                .passCode(ticket.getPassCode())
                .ticketStatus(ticket.getTicketStatus())
                .issuedAt(ticket.getIssuedAt())
                .checkedInAt(ticket.getCheckedInAt())
                .build();
    }

    private TicketVerifyResponse buildVerifyResponse(boolean valid, String message, Ticket ticket, Booking booking) {
        return TicketVerifyResponse.builder()
                .valid(valid)
                .message(message)
                .ticketId(ticket.getTicketId())
                .bookingId(ticket.getBookingId())
                .activityId(ticket.getActivityId())
                .userId(ticket.getUserId())
                .passCode(ticket.getPassCode())
                .bookingStatus(booking.getBookingStatus())
                .ticketStatus(ticket.getTicketStatus())
                .checkedInAt(ticket.getCheckedInAt())
                .build();
    }
}
