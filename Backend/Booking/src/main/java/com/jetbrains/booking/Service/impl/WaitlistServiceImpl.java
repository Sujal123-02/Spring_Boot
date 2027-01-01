package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.external.ExperienceDto;
import com.jetbrains.booking.DTO.external.MembershipCheckDto;
import com.jetbrains.booking.DTO.external.NotificationRequestDto;
import com.jetbrains.booking.DTO.external.NotificationResponseDto;
import com.jetbrains.booking.DTO.external.SessionDto;
import com.jetbrains.booking.DTO.external.UserDto;
import com.jetbrains.booking.DTO.request.CreateWaitlistRequest;
import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.Exception.WaitlistNotFoundException;
import com.jetbrains.booking.Mapper.WaitlistMapper;
import com.jetbrains.booking.Repository.BookingRepository;
import com.jetbrains.booking.Repository.WaitlistRepository;
import com.jetbrains.booking.Service.WaitlistService;
import com.jetbrains.booking.client.CommunityAccessClient;
import com.jetbrains.booking.client.ExperienceSessionClient;
import com.jetbrains.booking.client.IdentityUserClient;
import com.jetbrains.booking.client.NotificationClient;
import com.jetbrains.booking.entity.Waitlist;
import com.jetbrains.booking.enums.BookingStatus;
import com.jetbrains.booking.enums.WaitlistStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class WaitlistServiceImpl implements WaitlistService {

    private final WaitlistRepository waitlistRepository;
    private final BookingRepository bookingRepository;
    private final WaitlistMapper waitlistMapper;
    private final IdentityUserClient identityUserClient;
    private final ExperienceSessionClient experienceSessionClient;
    private final CommunityAccessClient communityAccessClient;
    private final NotificationClient notificationClient;

    @Value("${booking.waitlist.offer-seconds:900}")
    private long offerSeconds;

    @Value("${app.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    private static final ZoneId INDIA_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DISPLAY_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    @Override
    public WaitlistResponse joinWaitlist(CreateWaitlistRequest request) {
        UUID sessionId = request.getSessionId();
        UUID userId = request.getUserId();

        UserDto user = identityUserClient.getUserById(userId);
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            throw new IllegalStateException("Email address is required");
        }

        SessionDto session = experienceSessionClient.getSessionById(sessionId);
        if (!"FULL".equalsIgnoreCase(session.getStatus())) {
            throw new IllegalStateException("Waitlist is available only for full sessions");
        }
        if (!getSessionStart(session).isAfter(Instant.now())) {
            throw new IllegalStateException("Session has already started");
        }

        ExperienceDto experience = experienceSessionClient.getExperienceById(session.getExperienceId());
        if (!hasAccess(experience, userId)) {
            throw new IllegalStateException("Community membership is required");
        }

        if (alreadyBooked(sessionId, userId)) {
            throw new IllegalStateException("You already have an active booking");
        }

        boolean alreadyWaiting = waitlistRepository.existsBySessionIdAndUserIdAndStatusIn(
                sessionId, userId, List.of(WaitlistStatus.WAITING, WaitlistStatus.OFFERED));
        if (alreadyWaiting) {
            throw new IllegalStateException("You have already joined the waitlist");
        }

        Waitlist waitlist = Waitlist.builder()
                .sessionId(sessionId)
                .userId(userId)
                .status(WaitlistStatus.WAITING)
                .activeKey(sessionId + ":" + userId)
                .build();

        return waitlistMapper.toResponse(waitlistRepository.saveAndFlush(waitlist));
    }

    @Override
    @Transactional(readOnly = true)
    public WaitlistResponse getMyWaitlist(UUID sessionId, UUID userId) {
        Waitlist waitlist = waitlistRepository
                .findFirstBySessionIdAndUserIdOrderByCreatedAtDescWaitlistIdDesc(sessionId, userId)
                .orElseThrow(() -> new IllegalStateException("No waitlist entry found"));
        return waitlistMapper.toResponse(waitlist);
    }

    @Override
    public void removeFromWaitlist(UUID waitlistId) {
        UUID sessionId = waitlistRepository.findSessionIdByWaitlistId(waitlistId)
                .orElseThrow(() -> new WaitlistNotFoundException(waitlistId));

        List<Waitlist> queue = waitlistRepository.findSessionQueueForUpdate(sessionId);
        Waitlist entry = queue.stream()
                .filter(w -> w.getWaitlistId().equals(waitlistId))
                .findFirst()
                .orElseThrow(() -> new WaitlistNotFoundException(waitlistId));

        if (entry.getStatus() != WaitlistStatus.WAITING && entry.getStatus() != WaitlistStatus.OFFERED) {
            throw new IllegalStateException("Waitlist entry is no longer active");
        }

        entry.setStatus(WaitlistStatus.DECLINED);
        entry.setActiveKey(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UUID> getActiveWaitlistSessions() {
        return waitlistRepository.findActiveSessionIds(
                List.of(WaitlistStatus.WAITING, WaitlistStatus.OFFERED));
    }

    @Override
    public void processWaitlist(UUID sessionId) {
        List<Waitlist> queue = waitlistRepository.findSessionQueueForUpdate(sessionId);
        if (queue.isEmpty())
            return;

        SessionDto session = experienceSessionClient.getSessionById(sessionId);
        Instant now = Instant.now();
        Instant sessionStart = getSessionStart(session);

        if (!sessionStart.isAfter(now)
                || "CANCELLED".equalsIgnoreCase(session.getStatus())
                || "COMPLETED".equalsIgnoreCase(session.getStatus())) {
            queue.stream()
                    .filter(w -> w.getStatus() == WaitlistStatus.WAITING || w.getStatus() == WaitlistStatus.OFFERED)
                    .forEach(this::expireEntry);
            return;
        }

        for (Waitlist entry : queue) {
            if (entry.getStatus() == WaitlistStatus.OFFERED) {
                if (entry.getOfferExpiresAt() != null && entry.getOfferExpiresAt().isAfter(now)) {
                    return;
                }
                expireEntry(entry);
            }
        }

        if (!"OPEN".equalsIgnoreCase(session.getStatus())
                || session.getAvailableSeats() == null
                || session.getAvailableSeats() <= 0) {
            return;
        }

        Waitlist previousOffer = queue.stream()
                .filter(w -> w.getOfferedAt() != null)
                .max(Comparator.comparing(Waitlist::getOfferedAt))
                .orElse(null);
        if (previousOffer != null
                && previousOffer.getStatus() != WaitlistStatus.DECLINED
                && previousOffer.getOfferExpiresAt() != null
                && previousOffer.getOfferExpiresAt().isAfter(now)) {
            return;
        }

        ExperienceDto experience = experienceSessionClient.getExperienceById(session.getExperienceId());

        for (Waitlist entry : queue) {
            if (entry.getStatus() != WaitlistStatus.WAITING)
                continue;

            if (alreadyBooked(sessionId, entry.getUserId()) || !hasAccess(experience, entry.getUserId())) {
                expireEntry(entry);
                continue;
            }

            Instant offeredAt = Instant.now();
            if (!sessionStart.isAfter(offeredAt))
                return;

            Instant expiresAt = offeredAt.plusSeconds(offerSeconds);
            if (expiresAt.isAfter(sessionStart)) {
                expiresAt = sessionStart;
            }

            sendOfferEmail(entry, session, experience, expiresAt);
            entry.setStatus(WaitlistStatus.OFFERED);
            entry.setOfferedAt(offeredAt);
            entry.setOfferExpiresAt(expiresAt);

            log.info("Priority offer sent for session {} to user {}", sessionId, entry.getUserId());
            return;
        }
    }

    @Override
    public Waitlist validateBookingAccess(UUID sessionId, UUID userId) {
        List<Waitlist> queue = waitlistRepository.findSessionQueueForUpdate(sessionId);
        Instant now = Instant.now();

        for (Waitlist entry : queue) {
            if (entry.getStatus() == WaitlistStatus.OFFERED
                    && entry.getOfferExpiresAt() != null
                    && entry.getOfferExpiresAt().isAfter(now)) {
                if (entry.getUserId().equals(userId)) {
                    return entry;
                }
                throw new IllegalStateException("Priority booking is currently active");
            }
        }

        boolean hasWaitingUsers = queue.stream()
                .anyMatch(w -> w.getStatus() == WaitlistStatus.WAITING);
        if (hasWaitingUsers) {
            throw new IllegalStateException("Seats are currently reserved for waitlist priority access");
        }

        return null;
    }

    private boolean alreadyBooked(UUID sessionId, UUID userId) {
        return bookingRepository.existsBySessionIdAndUserIdAndBookingStatusIn(
                sessionId, userId, List.of(BookingStatus.PENDING, BookingStatus.CONFIRMED));
    }

    private boolean hasAccess(ExperienceDto experience, UUID userId) {
        if (!"MEMBERS".equalsIgnoreCase(experience.getVisibility())) {
            return true;
        }
        MembershipCheckDto membership = communityAccessClient.checkMembership(experience.getTitle(), userId);
        return membership != null && Boolean.TRUE.equals(membership.getIsMember());
    }

    private Instant getSessionStart(SessionDto session) {
        if (session.getStartDateTime() == null) {
            throw new IllegalStateException("Session start time is missing");
        }
        return session.getStartDateTime().atZone(INDIA_ZONE).toInstant();
    }

    private void expireEntry(Waitlist entry) {
        entry.setStatus(WaitlistStatus.EXPIRED);
        entry.setActiveKey(null);
    }

    private void sendOfferEmail(Waitlist entry, SessionDto session, ExperienceDto experience, Instant expiresAt) {
        UserDto user = identityUserClient.getUserById(entry.getUserId());
        if (user == null || user.getEmail() == null || user.getEmail().isBlank()) {
            throw new IllegalStateException("Email address unavailable");
        }

        String name = (user.getFirstName() == null || user.getFirstName().isBlank())
                ? "there"
                : user.getFirstName();
        String expiryTime = expiresAt.atZone(INDIA_ZONE).format(DISPLAY_FMT);
        String bookingLink = frontendUrl + "/experience/" + session.getExperienceId()
                + "?sessionId=" + session.getSessionId();

        String message = """
                Hey %s,

                Good news! Your turn has arrived.

                Experience: %s
                Session: %s IST
                Available spots: %d

                You have priority booking access until %s IST.

                Choose your tickets and start checkout here:
                %s

                See you this weekend!
                Team weekend.
                """.formatted(
                name,
                experience.getTitle(),
                session.getStartDateTime().format(DISPLAY_FMT),
                session.getAvailableSeats(),
                expiryTime,
                bookingLink);

        NotificationRequestDto req = NotificationRequestDto.builder()
                .recipient(user.getEmail())
                .notificationType("ACTIVITY")
                .channel("EMAIL")
                .subject("Your turn to book | weekend.")
                .message(message)
                .build();

        NotificationResponseDto res = notificationClient.sendNotification(req);
        if (res == null || !"SENT".equalsIgnoreCase(res.getStatus())) {
            throw new IllegalStateException("Waitlist email delivery failed");
        }
    }
}
