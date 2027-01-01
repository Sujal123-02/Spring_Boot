package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.CreateShareLinkRequest;
import com.jetbrains.booking.DTO.request.StaffVerifyPinRequest;
import com.jetbrains.booking.DTO.request.TicketVerifyRequest;
import com.jetbrains.booking.DTO.response.ShareLinkResponse;
import com.jetbrains.booking.DTO.response.StaffGuestSummaryResponse;
import com.jetbrains.booking.DTO.response.StaffSessionViewResponse;
import com.jetbrains.booking.DTO.response.TicketVerifyResponse;
import com.jetbrains.booking.DTO.external.UserDto;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Repository.CheckInRepository;
import com.jetbrains.booking.Repository.SessionShareLinkRepository;
import com.jetbrains.booking.client.IdentityUserClient;
import com.jetbrains.booking.entity.Booking;
import com.jetbrains.booking.entity.CheckIn;
import com.jetbrains.booking.entity.SessionShareLink;
import com.jetbrains.booking.enums.AttendanceStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class StaffCheckInService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final SessionShareLinkRepository shareLinkRepository;
    private final BookingRepository bookingRepository;
    private final CheckInRepository checkInRepository;
    private final IdentityUserClient identityUserClient;
    private final TicketService ticketService;

    @Transactional
    public ShareLinkResponse createShareLink(CreateShareLinkRequest request) {
        if (request == null || request.getSessionId() == null || request.getOrganizerId() == null) {
            throw new IllegalArgumentException("sessionId and organizerId are required");
        }

        byte[] tokenBytes = new byte[24];
        RANDOM.nextBytes(tokenBytes);
        String shareToken = Base64.getUrlEncoder().withoutPadding().encodeToString(tokenBytes);
        String pin = String.format("%06d", RANDOM.nextInt(1_000_000));
        Instant expiresAt = request.getExpiresAt() != null
                ? request.getExpiresAt()
                : Instant.now().plus(12, ChronoUnit.HOURS);

        SessionShareLink saved = shareLinkRepository.saveAndFlush(
                SessionShareLink.builder()
                        .shareToken(shareToken)
                        .pin(pin)
                        .sessionId(request.getSessionId())
                        .organizerId(request.getOrganizerId())
                        .experienceTitle(request.getExperienceTitle())
                        .sessionLabel(request.getSessionLabel())
                        .expiresAt(expiresAt)
                        .build()
        );

        return ShareLinkResponse.builder()
                .shareToken(saved.getShareToken())
                .pin(saved.getPin())
                .sessionId(saved.getSessionId())
                .organizerId(saved.getOrganizerId())
                .experienceTitle(saved.getExperienceTitle())
                .sessionLabel(saved.getSessionLabel())
                .expiresAt(saved.getExpiresAt())
                .build();
    }

    private SessionShareLink validateShareAccess(String shareToken, String pin) {
        SessionShareLink link = shareLinkRepository.findByShareToken(shareToken)
                .orElseThrow(() -> new IllegalArgumentException("Check-in link is invalid or not found."));

        if (link.getExpiresAt().isBefore(Instant.now())) {
            throw new IllegalStateException("This temporary check-in link has expired.");
        }
        if (pin == null || !link.getPin().equals(pin.trim())) {
            throw new IllegalArgumentException("Incorrect 6-digit staff PIN.");
        }
        return link;
    }

    @Transactional(readOnly = true)
    public StaffSessionViewResponse verifyAndLoadSession(String shareToken, StaffVerifyPinRequest request) {
        SessionShareLink link = validateShareAccess(shareToken, request != null ? request.getPin() : null);
        List<Booking> bookings = bookingRepository.findBySessionId(link.getSessionId());

        List<StaffGuestSummaryResponse> guests = bookings.stream().map(b -> {
            String guestName = "Guest";
            try {
                UserDto u = identityUserClient.getUserById(b.getUserId());
                if (u != null) {
                    String full = ((u.getFirstName() != null ? u.getFirstName() : "") + " "
                            + (u.getLastName() != null ? u.getLastName() : "")).trim();
                    if (!full.isEmpty()) guestName = full;
                }
            } catch (Exception ignored) {
            }
            Optional<CheckIn> ci = checkInRepository.findByBookingBookingId(b.getBookingId());
            boolean checkedIn = ci.isPresent() && ci.get().getAttendanceStatus() == AttendanceStatus.CHECKED_IN;
            return StaffGuestSummaryResponse.builder()
                    .bookingId(b.getBookingId())
                    .userId(b.getUserId())
                    .guestName(guestName)
                    .seatNumber(b.getSeatNumber())
                    .bookingStatus(b.getBookingStatus().name())
                    .checkedIn(checkedIn)
                    .checkInTime(ci.map(CheckIn::getCheckInTime).orElse(null))
                    .build();
        }).toList();

        return StaffSessionViewResponse.builder()
                .sessionId(link.getSessionId())
                .organizerId(link.getOrganizerId())
                .experienceTitle(link.getExperienceTitle())
                .sessionLabel(link.getSessionLabel())
                .expiresAt(link.getExpiresAt())
                .guests(guests)
                .build();
    }

    @Transactional
    public TicketVerifyResponse scanWithStaffLink(String shareToken, StaffVerifyPinRequest request) {
        SessionShareLink link = validateShareAccess(shareToken, request != null ? request.getPin() : null);
        TicketVerifyRequest scanReq = new TicketVerifyRequest(
                request != null ? request.getQrToken() : null,
                request != null ? request.getPassCode() : null,
                link.getOrganizerId(),
                link.getSessionId(),
                null,
                null,
                false
        );
        return ticketService.scanAndCheckIn(scanReq);
    }
}
