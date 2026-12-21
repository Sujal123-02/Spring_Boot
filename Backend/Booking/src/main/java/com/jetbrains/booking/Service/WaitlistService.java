package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.CreateWaitlistRequest;
import com.jetbrains.booking.DTO.response.WaitlistResponse;

import java.util.List;
import java.util.UUID;

public interface WaitlistService {
    WaitlistResponse joinWaitlist(CreateWaitlistRequest request);

    List<WaitlistResponse> getWaitlistBySession(UUID sessionId);

    void removeFromWaitlist(UUID waitlistId);
}
