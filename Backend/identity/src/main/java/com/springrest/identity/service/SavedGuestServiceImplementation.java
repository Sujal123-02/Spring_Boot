package com.springrest.identity.service;

import com.springrest.identity.dto.SavedGuestRequest;
import com.springrest.identity.dto.SavedGuestResponse;
import com.springrest.identity.entity.SavedGuest;
import com.springrest.identity.entity.User;
import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.UserStatus;
import com.springrest.identity.exceptionHandling.SavedGuestNotFoundException;
import com.springrest.identity.exceptionHandling.UserNotFoundException;
import com.springrest.identity.repository.SavedGuestDao;
import com.springrest.identity.repository.UserDao;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class SavedGuestServiceImplementation implements SavedGuestService {

    private static final Logger logger = LoggerFactory.getLogger(SavedGuestServiceImplementation.class);

    private final SavedGuestDao savedGuestDao;
    private final UserDao userDao;
    private final OtpService otpService;

    public SavedGuestServiceImplementation(SavedGuestDao savedGuestDao, UserDao userDao, OtpService otpService) {
        this.savedGuestDao = savedGuestDao;
        this.userDao = userDao;
        this.otpService = otpService;
    }

    private void ensureActiveUser(UUID userId) {
        User user = userDao.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        if (user.getStatus() == UserStatus.DEACTIVATED) {
            throw new UserNotFoundException("User with userId " + userId + " not found");
        }
    }

    private SavedGuestResponse toResponse(SavedGuest guest) {
        SavedGuestResponse response = new SavedGuestResponse();
        response.setSavedGuestId(guest.getSavedGuestId());
        response.setUserId(guest.getUserId());
        response.setFullName(guest.getFullName());
        response.setMobileNumber(guest.getMobileNumber());
        response.setEmail(guest.getEmail());
        response.setAge(guest.getAge());
        response.setRelationshipType(guest.getRelationshipType());
        response.setCreatedAt(guest.getCreatedAt());
        response.setUpdatedAt(guest.getUpdatedAt());
        return response;
    }

    private void applyRequest(SavedGuest guest, SavedGuestRequest request) {
        guest.setFullName(request.getFullName().trim());
        String normalizedMobile = otpService.normalizeAndValidateTarget(OtpChannel.SMS, request.getMobileNumber());
        guest.setMobileNumber(normalizedMobile);

        if (request.getEmail() != null && !request.getEmail().isBlank()) {
            String normalizedEmail = otpService.normalizeAndValidateTarget(OtpChannel.EMAIL, request.getEmail());
            guest.setEmail(normalizedEmail);
        } else {
            guest.setEmail(null);
        }
        guest.setAge(request.getAge());
        guest.setRelationshipType(request.getRelationshipType());
    }

    @Override
    public List<SavedGuestResponse> findByUserId(UUID userId) {
        ensureActiveUser(userId);
        return savedGuestDao.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public SavedGuestResponse save(UUID userId, SavedGuestRequest request) {
        ensureActiveUser(userId);
        SavedGuest guest = new SavedGuest();
        guest.setUserId(userId);
        applyRequest(guest, request);

        SavedGuest saved = savedGuestDao.saveAndFlush(guest);
        logger.info("Added savedGuestId={} for userId={}", saved.getSavedGuestId(), userId);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public SavedGuestResponse update(UUID userId, UUID savedGuestId, SavedGuestRequest request) {
        ensureActiveUser(userId);
        SavedGuest guest = savedGuestDao.findBySavedGuestIdAndUserId(savedGuestId, userId)
                .orElseThrow(() -> new SavedGuestNotFoundException(
                        "Saved guest with id " + savedGuestId + " not found"));

        applyRequest(guest, request);
        SavedGuest updated = savedGuestDao.saveAndFlush(guest);
        logger.info("Updated savedGuestId={} for userId={}", updated.getSavedGuestId(), userId);
        return toResponse(updated);
    }

    @Override
    @Transactional
    public void delete(UUID userId, UUID savedGuestId) {
        ensureActiveUser(userId);
        SavedGuest guest = savedGuestDao.findBySavedGuestIdAndUserId(savedGuestId, userId)
                .orElseThrow(() -> new SavedGuestNotFoundException(
                        "Saved guest with id " + savedGuestId + " not found"));

        savedGuestDao.delete(guest);
        logger.info("Deleted savedGuestId={} for userId={}", savedGuestId, userId);
    }
}
