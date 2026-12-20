package com.springrest.identity.service;

import com.springrest.identity.dto.SavedGuestRequest;
import com.springrest.identity.dto.SavedGuestResponse;

import java.util.List;
import java.util.UUID;

public interface SavedGuestService {
    List<SavedGuestResponse> findByUserId(UUID userId);
    SavedGuestResponse save(UUID userId, SavedGuestRequest request);
    SavedGuestResponse update(UUID userId, UUID savedGuestId, SavedGuestRequest request);
    void delete(UUID userId, UUID savedGuestId);
}
