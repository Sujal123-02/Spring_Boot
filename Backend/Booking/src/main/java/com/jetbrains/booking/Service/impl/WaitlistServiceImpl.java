package com.jetbrains.booking.Service.impl;

import com.jetbrains.booking.DTO.request.CreateWaitlistRequest;
import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.Exception.WaitlistNotFoundException;
import com.jetbrains.booking.Mapper.WaitlistMapper;
import com.jetbrains.booking.Repository.WaitlistRepository;
import com.jetbrains.booking.Service.WaitlistService;
import com.jetbrains.booking.entity.Waitlist;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.jetbrains.booking.client.ExperienceSessionClient;
import com.jetbrains.booking.client.IdentityUserClient;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@Transactional
@RequiredArgsConstructor
public class WaitlistServiceImpl implements WaitlistService {

    private final WaitlistRepository waitlistRepository;
    private final WaitlistMapper waitlistMapper;
    private final IdentityUserClient identityUserClient;
    private final ExperienceSessionClient experienceSessionClient;

    @Override
    public WaitlistResponse joinWaitlist(CreateWaitlistRequest request) {
        log.info("Adding user {} to waitlist for session {}", request.getUserId(), request.getSessionId());
        identityUserClient.getUserById(request.getUserId());
        experienceSessionClient.getSessionById(request.getSessionId());

        int nextPosition = waitlistRepository.findBySessionIdOrderByPositionAsc(request.getSessionId()).size() + 1;

        Waitlist waitlist = Waitlist.builder()
                .sessionId(request.getSessionId())
                .userId(request.getUserId())
                .position(nextPosition)
                .build();

        Waitlist saved = waitlistRepository.save(waitlist);
        return waitlistMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WaitlistResponse> getWaitlistBySession(UUID sessionId) {
        log.info("Getting waitlist for session: {}", sessionId);
        return waitlistRepository.findBySessionIdOrderByPositionAsc(sessionId)
                .stream()
                .map(waitlistMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    public void removeFromWaitlist(UUID waitlistId) {
        log.info("Removing waitlist entry: {}", waitlistId);
        Waitlist waitlist = waitlistRepository.findById(waitlistId)
                .orElseThrow(() -> new WaitlistNotFoundException(waitlistId));
        waitlistRepository.delete(waitlist);
    }
}
