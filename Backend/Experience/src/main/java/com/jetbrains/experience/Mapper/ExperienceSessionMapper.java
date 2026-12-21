package com.jetbrains.experience.Mapper;

import com.jetbrains.experience.DTO.response.SessionResponse;
import com.jetbrains.experience.entity.ExperienceSession;
import org.springframework.stereotype.Component;

@Component
public class ExperienceSessionMapper {

    public SessionResponse toResponse(ExperienceSession session) {
        return SessionResponse.builder()
                .sessionId(session.getSessionId())
                .experienceId(session.getExperienceId())
                .startDateTime(session.getStartDateTime())
                .endDateTime(session.getEndDateTime())
                .capacity(session.getCapacity())
                .availableSeats(session.getAvailableSeats())
                .price(session.getPrice())
                .status(session.getStatus().name())
                .build();
    }
}
