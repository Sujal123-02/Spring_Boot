package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.CreateWaitlistRequest;
import com.jetbrains.booking.DTO.response.WaitlistResponse;
import com.jetbrains.booking.entity.Waitlist;

import java.util.List;
import java.util.UUID;

public interface WaitlistService {

    WaitlistResponse joinWaitlist(CreateWaitlistRequest request);

    WaitlistResponse getMyWaitlist(UUID sessionId, UUID userId);

    void removeFromWaitlist(UUID waitlistId);

    List<UUID> getActiveWaitlistSessions();

    void processWaitlist(UUID sessionId);

    Waitlist validateBookingAccess(UUID sessionId, UUID userId);
}
