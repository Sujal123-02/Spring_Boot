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

    @Override
    public SessionResponse createSession(CreateSessionRequest request) {
        log.info("Creating session for experience: {}", request.getExperienceId());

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

        if (request.getStartDateTime() != null) {
            session.setStartDateTime(request.getStartDateTime());
        }
        if (request.getEndDateTime() != null) {
            session.setEndDateTime(request.getEndDateTime());
        }
        if (request.getCapacity() != null) {
            session.setCapacity(request.getCapacity());
        }
        if (request.getPrice() != null) {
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
