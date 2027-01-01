package com.jetbrains.booking.Mapper;

import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.entity.Waitlist;
import com.jetbrains.booking.enums.WaitlistStatus;
import org.springframework.stereotype.Component;

@Component
public class WaitlistMapper {

    public WaitlistResponse toResponse(Waitlist waitlist) {
        return WaitlistResponse.builder()
                .waitlistId(waitlist.getWaitlistId())
                .sessionId(waitlist.getSessionId())
                .userId(waitlist.getUserId())
                .status(waitlist.getStatus() == null ? WaitlistStatus.WAITING : waitlist.getStatus())

                .offeredAt(waitlist.getOfferedAt())

                .offerExpiresAt(waitlist.getOfferExpiresAt())

                .bookingId(waitlist.getBookingId())
                .createdAt(waitlist.getCreatedAt())
                .build();
    }
}
