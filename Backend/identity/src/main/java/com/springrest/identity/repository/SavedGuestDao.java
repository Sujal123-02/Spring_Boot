package com.springrest.identity.repository;

import com.springrest.identity.entity.SavedGuest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SavedGuestDao extends JpaRepository<SavedGuest, UUID> {
    List<SavedGuest> findByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<SavedGuest> findBySavedGuestIdAndUserId(UUID savedGuestId, UUID userId);
}
