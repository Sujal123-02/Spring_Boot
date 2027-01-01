package com.jetbrains.experience.Scheduler;

import com.jetbrains.experience.Repository.ExperienceSessionRepository;
import com.jetbrains.experience.entity.ExperienceSession;
import com.jetbrains.experience.enums.SessionStatus;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class SessionStatusScheduler {

    private final ExperienceSessionRepository sessionRepository;

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void markCompletedSessions() {
        LocalDateTime now = LocalDateTime.now();
        List<ExperienceSession> activeSessions = sessionRepository.findByStatusIn(
                List.of(SessionStatus.OPEN, SessionStatus.FULL));
        for (ExperienceSession session : activeSessions) {
            if (session.getEndDateTime() != null && !session.getEndDateTime().isAfter(now)) {
                session.setStatus(SessionStatus.COMPLETED);
                log.info("Marked session {} as COMPLETED", session.getSessionId());
            }
        }
    }
}
