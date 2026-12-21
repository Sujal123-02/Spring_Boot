package com.jetbrains.booking.Mapper;

import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.entity.Waitlist;
import org.springframework.stereotype.Component;

@Component
public class WaitlistMapper {

    public WaitlistResponse toResponse(Waitlist waitlist) {
        return WaitlistResponse.builder()
                .waitlistId(waitlist.getWaitlistId())
                .sessionId(waitlist.getSessionId())
                .userId(waitlist.getUserId())
                .position(waitlist.getPosition())
                .createdAt(waitlist.getCreatedAt())
                .build();
    }
}
