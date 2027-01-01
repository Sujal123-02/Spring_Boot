package com.jetbrains.experience.Service.impl;

import com.jetbrains.experience.DTO.request.CreateSessionRequest;
import com.jetbrains.experience.DTO.request.UpdateSessionRequest;
import com.jetbrains.experience.DTO.response.SessionResponse;
import com.jetbrains.experience.Exception.SessionNotFoundException;
import com.jetbrains.experience.Mapper.ExperienceSessionMapper;
import com.jetbrains.experience.Repository.ExperienceSessionRepository;
import com.jetbrains.experience.Service.ExperienceSessionService;
import com.jetbrains.experience.entity.ExperienceSession;
import com.jetbrains.experience.enums.SessionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class ExperienceSessionServiceImpl implements ExperienceSessionService {

    private final ExperienceSessionRepository sessionRepository;
    private final ExperienceSessionMapper sessionMapper;

    private static final long MIN_SESSION_MINUTES = 30;
    private static final long MAX_SESSION_HOURS = 72;
    private static final long MAX_BOOKING_HORIZON_DAYS = 90;
    private static final int MAX_SEATS = 5000;
    private static final BigDecimal MAX_PRICE = new BigDecimal("100000");

    private void validateSessionWindow(LocalDateTime start, LocalDateTime end, boolean checkHorizon) {
        if (start == null || end == null) {
            throw new IllegalArgumentException("Start date/time and end date/time are mandatory.");
        }
        if (!end.isAfter(start)) {
            throw new IllegalArgumentException("End time must be after start time.");
        }
        long durationMinutes = Duration.between(start, end).toMinutes();
        if (durationMinutes < MIN_SESSION_MINUTES) {
            throw new IllegalArgumentException("Session duration must be at least 30 minutes.");
        }
        if (durationMinutes > MAX_SESSION_HOURS * 60) {
            throw new IllegalArgumentException("Session duration cannot exceed 72 hours (3 days).");
        }
        if (checkHorizon) {
            LocalDateTime now = LocalDateTime.now();
            if (start.isBefore(now.minusMinutes(5))) {
                throw new IllegalArgumentException("Session start date and time cannot be in the past.");
            }
            if (start.isAfter(now.plusDays(MAX_BOOKING_HORIZON_DAYS))) {
                throw new IllegalArgumentException("Sessions can only be scheduled up to 90 days ahead.");
            }
        }
    }

    private void validateCapacityAndPrice(Integer capacity, BigDecimal price) {
        if (capacity == null || capacity < 1) {
            throw new IllegalArgumentException("Seat capacity must be greater than 0.");
        }
        if (capacity > MAX_SEATS) {
            throw new IllegalArgumentException("Seat capacity cannot exceed 5000 seats.");
        }
        if (price == null || price.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be greater than 0.");
        }
        if (price.compareTo(MAX_PRICE) > 0) {
            throw new IllegalArgumentException("Price cannot exceed ₹1,00,000 per pass.");
        }
    }

    @Override
    public SessionResponse createSession(CreateSessionRequest request) {
        log.info("Creating session for experience: {}", request.getExperienceId());

        if (request.getExperienceId() == null) {
            throw new IllegalArgumentException("Experience is mandatory.");
        }
        validateCapacityAndPrice(request.getCapacity(), request.getPrice());
        validateSessionWindow(request.getStartDateTime(), request.getEndDateTime(), true);

        ExperienceSession session = ExperienceSession.builder()
                .experienceId(request.getExperienceId())
                .startDateTime(request.getStartDateTime())
                .endDateTime(request.getEndDateTime())
                .capacity(request.getCapacity())
                .availableSeats(request.getCapacity())
                .price(request.getPrice())
                .status(SessionStatus.OPEN)
                .build();

        ExperienceSession saved = sessionRepository.save(session);
        return sessionMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public SessionResponse getSessionById(UUID sessionId) {
        log.info("Getting session: {}", sessionId);
        ExperienceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new SessionNotFoundException(sessionId));
        return sessionMapper.toResponse(session);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SessionResponse> getAllSessions() {
        log.info("Getting all sessions");
        return sessionRepository.findAll()
                .stream()
                .map(sessionMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<SessionResponse> getSessionsByExperienceId(UUID experienceId) {
        log.info("Getting sessions for experience: {}", experienceId);
        return sessionRepository.findByExperienceId(experienceId)
                .stream()
                .map(sessionMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public SessionResponse updateSession(UUID sessionId, UpdateSessionRequest request) {
        log.info("Updating session: {}", sessionId);
        ExperienceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new SessionNotFoundException(sessionId));

        LocalDateTime effectiveStart = request.getStartDateTime() != null
                ? request.getStartDateTime()
                : session.getStartDateTime();
        LocalDateTime effectiveEnd = request.getEndDateTime() != null
                ? request.getEndDateTime()
                : session.getEndDateTime();

        if (request.getStartDateTime() != null || request.getEndDateTime() != null) {
            validateSessionWindow(
                    effectiveStart,
                    effectiveEnd,
                    request.getStartDateTime() != null
            );
            session.setStartDateTime(effectiveStart);
            session.setEndDateTime(effectiveEnd);
        }
        if (request.getCapacity() != null) {
            int nextCap = request.getCapacity();
            if (nextCap < 1) {
                throw new IllegalArgumentException("Seat capacity must be greater than 0.");
            }
            if (nextCap > MAX_SEATS) {
                throw new IllegalArgumentException("Seat capacity cannot exceed 5000 seats.");
            }
            int bookedSeats = Math.max(0, session.getCapacity() - session.getAvailableSeats());
            if (nextCap < bookedSeats) {
                throw new IllegalArgumentException(
                        "Seat capacity cannot be less than already booked seats (" + bookedSeats + ")."
                );
            }
            session.setCapacity(nextCap);
            session.setAvailableSeats(nextCap - bookedSeats);
        }
        if (request.getPrice() != null) {
            if (request.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Price must be greater than 0.");
            }
            if (request.getPrice().compareTo(MAX_PRICE) > 0) {
                throw new IllegalArgumentException("Price cannot exceed ₹1,00,000 per pass.");
            }
            session.setPrice(request.getPrice());
        }
        if (request.getStatus() != null) {
            session.setStatus(request.getStatus());
        }

        ExperienceSession updated = sessionRepository.save(session);
        return sessionMapper.toResponse(updated);
    }

    @Override
    public void deleteSession(UUID sessionId) {
        log.info("Deleting session: {}", sessionId);
        ExperienceSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new SessionNotFoundException(sessionId));
        sessionRepository.delete(session);
    }

    @Override
    public SessionResponse reserveSeats(UUID sessionId, int count) {
        log.info("Reserving {} seat(s) for session: {}", count, sessionId);
        if (count <= 0) {
            throw new IllegalArgumentException("Seat count must be at least 1.");
        }

        ExperienceSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new SessionNotFoundException(sessionId));

        if (session.getStartDateTime() != null && !session.getStartDateTime().isAfter(LocalDateTime.now())) {
            throw new IllegalStateException("Booking for this session has closed.");
        }

        if (session.getStatus() != SessionStatus.OPEN || session.getAvailableSeats() < count) {
            throw new IllegalStateException("Session is not open or does not have enough available seats.");
        }

        session.setAvailableSeats(session.getAvailableSeats() - count);
        if (session.getAvailableSeats() == 0) {
            session.setStatus(SessionStatus.FULL);
        }

        return sessionMapper.toResponse(sessionRepository.save(session));
    }

    @Override
    public SessionResponse releaseSeats(UUID sessionId, int count) {
        log.info("Releasing {} seat(s) for session: {}", count, sessionId);
        if (count <= 0) {
            throw new IllegalArgumentException("Seat count must be at least 1.");
        }

        ExperienceSession session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() -> new SessionNotFoundException(sessionId));

        int updatedSeats = Math.min(session.getCapacity(), session.getAvailableSeats() + count);
        session.setAvailableSeats(updatedSeats);
        if (session.getStatus() == SessionStatus.FULL) {
            session.setStatus(SessionStatus.OPEN);
        }

        return sessionMapper.toResponse(sessionRepository.save(session));
    }
}
