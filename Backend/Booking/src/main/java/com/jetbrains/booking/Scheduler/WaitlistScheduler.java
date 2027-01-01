package com.jetbrains.booking.Scheduler;

import com.jetbrains.booking.Service.WaitlistService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class WaitlistScheduler {

    private final WaitlistService waitlistService;

    @Scheduled(fixedDelayString = "${booking.waitlist.scheduler-interval-ms:15000}")
    public void processWaitlists() {
        List<UUID> sessionIds = waitlistService.getActiveWaitlistSessions();

        for (UUID sessionId : sessionIds) {
            try {
                waitlistService.processWaitlist(sessionId);
            } catch (Exception ex) {
                log.error("Waitlist processing failed for session {}", sessionId, ex);
            }
        }
    }
}
