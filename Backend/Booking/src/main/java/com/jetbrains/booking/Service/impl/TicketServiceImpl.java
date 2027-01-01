package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.external.ExperienceDto;
import com.jetbrains.booking.DTO.external.SessionDto;
import com.jetbrains.booking.DTO.external.UserDto;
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
import com.jetbrains.booking.client.IdentityUserClient;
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
    private final IdentityUserClient identityUserClient;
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
        return buildVerifyResponse(true, "VALID_MATCH", "Check-in successful", ticket, booking, null, null, null);
    }

    @Override
    public TicketVerifyResponse scanAndCheckIn(TicketVerifyRequest request) {
        String code;
        try {
            code = resolveVerificationCode(request);
        } catch (IllegalArgumentException ex) {
            return TicketVerifyResponse.builder()
                    .valid(false)
                    .outcome("INVALID")
                    .message("Scan a QR code or enter a pass code")
                    .build();
        }

        Optional<Ticket> ticketOpt = ticketRepository.findByQrTokenOrPassCodeIgnoreCase(code, code);
        if (ticketOpt.isEmpty()) {
            return TicketVerifyResponse.builder()
                    .valid(false)
                    .outcome("INVALID")
                    .message("Invalid or cancelled pass")
                    .build();
        }

        Ticket ticket = ticketOpt.get();
        Optional<Booking> bookingOpt = bookingRepository.findById(ticket.getBookingId());
        if (bookingOpt.isEmpty()) {
            return TicketVerifyResponse.builder()
                    .valid(false)
                    .outcome("INVALID")
                    .message("Invalid or cancelled pass")
                    .build();
        }
        Booking booking = bookingOpt.get();

        if (ticket.getOrganizerId() != null
                && request.getOrganizerId() != null
                && !ticket.getOrganizerId().equals(request.getOrganizerId())) {
            return TicketVerifyResponse.builder()
                    .valid(false)
                    .outcome("INVALID")
                    .message("Pass belongs to a different host")
                    .build();
        }

        String guestName = resolveGuestName(ticket.getUserId());
        SessionContext ctx = resolveSessionContext(booking.getSessionId(), ticket.getActivityId());

        if (booking.getBookingStatus() != BookingStatus.CONFIRMED
                || ticket.getTicketStatus() == TicketStatus.CANCELLED
                || ticket.getTicketStatus() == TicketStatus.EXPIRED) {
            return buildVerifyResponse(
                    false,
                    "INVALID",
                    "Invalid or cancelled pass",
                    ticket,
                    booking,
                    guestName,
                    ctx.experienceTitle,
                    ctx.sessionStartTime
            );
        }

        if (ticket.getTicketStatus() == TicketStatus.USED) {
            return buildVerifyResponse(
                    false,
                    "DUPLICATE",
                    "Already checked in",
                    ticket,
                    booking,
                    guestName,
                    ctx.experienceTitle,
                    ctx.sessionStartTime
            );
        }

        if (request.getActiveSessionId() != null
                && booking.getSessionId() != null
                && !request.getActiveSessionId().equals(booking.getSessionId())) {
            return buildVerifyResponse(
                    false,
                    "WRONG_SESSION",
                    "Pass is for another session",
                    ticket,
                    booking,
                    guestName,
                    ctx.experienceTitle,
                    ctx.sessionStartTime
            );
        }

        LocalDateTime now = LocalDateTime.now();
        int updatedRows = ticketRepository.markTicketUsedIfValid(code, now);
        if (updatedRows == 0) {
            return buildVerifyResponse(
                    false,
                    "DUPLICATE",
                    "Already checked in",
                    ticket,
                    booking,
                    guestName,
                    ctx.experienceTitle,
                    ctx.sessionStartTime
            );
        }

        ticket.setTicketStatus(TicketStatus.USED);
        ticket.setCheckedInAt(now);

        checkInService.markCheckIn(CheckInRequest.builder()
                .bookingId(booking.getBookingId())
                .attendanceStatus(AttendanceStatus.CHECKED_IN)
                .build());

        log.info("QR scan checked in ticket {} for session {}", ticket.getTicketId(), booking.getSessionId());
        return buildVerifyResponse(
                true,
                "VALID_MATCH",
                "Checked in — " + (guestName != null ? guestName : "Guest"),
                ticket,
                booking,
                guestName,
                ctx.experienceTitle,
                ctx.sessionStartTime
        );
    }

    private String resolveGuestName(UUID userId) {
        if (userId == null) return null;
        try {
            UserDto u = identityUserClient.getUserById(userId);
            if (u != null) {
                String full = ((u.getFirstName() != null ? u.getFirstName() : "") + " "
                        + (u.getLastName() != null ? u.getLastName() : "")).trim();
                return full.isEmpty() ? u.getEmail() : full;
            }
        } catch (Exception ex) {
            log.debug("Could not resolve guest name for user {}: {}", userId, ex.getMessage());
        }
        return null;
    }

    private static class SessionContext {
        String experienceTitle;
        LocalDateTime sessionStartTime;
    }

    private SessionContext resolveSessionContext(UUID sessionId, UUID fallbackActivityId) {
        SessionContext ctx = new SessionContext();
        UUID expId = fallbackActivityId;
        try {
            if (sessionId != null) {
                SessionDto sess = experienceSessionClient.getSessionById(sessionId);
                if (sess != null) {
                    ctx.sessionStartTime = sess.getStartDateTime();
                    if (sess.getExperienceId() != null) {
                        expId = sess.getExperienceId();
                    }
                }
            }
            if (expId != null) {
                ExperienceDto exp = experienceSessionClient.getExperienceById(expId);
                if (exp != null) {
                    ctx.experienceTitle = exp.getTitle();
                }
            }
        } catch (Exception ex) {
            log.debug("Could not resolve session context {}: {}", sessionId, ex.getMessage());
        }
        return ctx;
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
        return buildVerifyResponse(valid, valid ? "VALID_MATCH" : "INVALID", message, ticket, booking, null, null, null);
    }

    private TicketVerifyResponse buildVerifyResponse(
            boolean valid,
            String outcome,
            String message,
            Ticket ticket,
            Booking booking,
            String guestName,
            String experienceTitle,
            LocalDateTime sessionStartTime
    ) {
        return TicketVerifyResponse.builder()
                .valid(valid)
                .outcome(outcome)
                .message(message)
                .ticketId(ticket.getTicketId())
                .bookingId(ticket.getBookingId())
                .sessionId(booking.getSessionId())
                .activityId(ticket.getActivityId())
                .userId(ticket.getUserId())
                .guestName(guestName)
                .experienceTitle(experienceTitle)
                .sessionStartTime(sessionStartTime)
                .passCode(ticket.getPassCode())
                .bookingStatus(booking.getBookingStatus())
                .ticketStatus(ticket.getTicketStatus())
                .checkedInAt(ticket.getCheckedInAt())
                .build();
    }
}
