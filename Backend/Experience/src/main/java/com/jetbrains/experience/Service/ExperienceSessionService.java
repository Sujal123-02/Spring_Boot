package com.jetbrains.experience.Service;

import com.jetbrains.experience.DTO.request.CreateSessionRequest;
import com.jetbrains.experience.DTO.request.UpdateSessionRequest;
import com.jetbrains.experience.DTO.response.SessionResponse;

import java.util.List;
import java.util.UUID;

public interface ExperienceSessionService {
    SessionResponse createSession(CreateSessionRequest request);

    SessionResponse getSessionById(UUID sessionId);

    List<SessionResponse> getAllSessions();

    List<SessionResponse> getSessionsByExperienceId(UUID experienceId);

    SessionResponse updateSession(UUID sessionId, UpdateSessionRequest request);

    void deleteSession(UUID sessionId);

    SessionResponse reserveSeats(UUID sessionId, int count);

    SessionResponse releaseSeats(UUID sessionId, int count);
}
