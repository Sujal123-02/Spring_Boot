package com.springrest.identity.service;

import com.springrest.identity.dto.*;
import com.springrest.identity.entity.User;
import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.OtpPurpose;
import com.springrest.identity.enums.Role;
import com.springrest.identity.enums.UserStatus;
import com.springrest.identity.exceptionHandling.AccountDisabledException;
import com.springrest.identity.exceptionHandling.DuplicateEmailException;
import com.springrest.identity.exceptionHandling.DuplicateMobileNumberException;
import com.springrest.identity.exceptionHandling.UserNotFoundException;
import com.springrest.identity.repository.UserDao;
import com.springrest.identity.security.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class AuthServiceImplementation implements AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthServiceImplementation.class);

    private final OtpService otpService;
    private final UserDao userDao;
    private final JwtService jwtService;

    public AuthServiceImplementation(OtpService otpService, UserDao userDao, JwtService jwtService) {
        this.otpService = otpService;
        this.userDao = userDao;
        this.jwtService = jwtService;
    }

    @Override
    public SendOtpResponse sendOtp(SendOtpRequest request) {
        return otpService.sendOtp(request);
    }

    @Override
    @Transactional
    public AuthResponse registerWithOtp(RegisterOtpRequest request) {
        OtpChannel channel = request.getChannel();
        String target = otpService.normalizeAndValidateTarget(channel, request.getTarget());

        // 1. Verify OTP first (runs in REQUIRES_NEW so failed attempts persist)
        otpService.verifyOtp(channel, target, OtpPurpose.REGISTER, request.getOtp());

        // 2. Re-check uniqueness before creating the user
        if (channel == OtpChannel.EMAIL && userDao.existsByEmail(target)) {
            throw new DuplicateEmailException("Account already exists with this email. Please sign in.");
        }
        if (channel == OtpChannel.SMS && userDao.existsByMobileNumber(target)) {
            throw new DuplicateMobileNumberException("Account already exists with this mobile number. Please sign in.");
        }

        // 3. Create verified USER
        User user = new User();
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        if (channel == OtpChannel.EMAIL) {
            user.setEmail(target);
            user.setEmailVerified(true);
        } else {
            user.setMobileNumber(target);
            user.setMobileVerified(true);
        }
        user.setRole(Role.USER);
        user.setStatus(UserStatus.ACTIVE);

        User savedUser = userDao.saveAndFlush(user);
        logger.info("Registered new USER userId={} via {}", savedUser.getUserId(), channel);

        AuthResponse response = new AuthResponse();
        response.setAccessToken(jwtService.generateToken(savedUser));
        response.setUser(toUserResponse(savedUser));
        return response;
    }

    @Override
    @Transactional
    public AuthResponse loginWithOtp(LoginOtpRequest request) {
        OtpChannel channel = request.getChannel();
        String target = otpService.normalizeAndValidateTarget(channel, request.getTarget());

        // 1. Verify OTP
        otpService.verifyOtp(channel, target, OtpPurpose.LOGIN, request.getOtp());

        // 2. Load & validate user status
        User user = (channel == OtpChannel.EMAIL)
                ? userDao.findByEmail(target)
                : userDao.findByMobileNumber(target);

        if (user == null || user.getStatus() == UserStatus.DEACTIVATED) {
            throw new UserNotFoundException("No account found. Please create an account first.");
        }
        if (user.getStatus() == UserStatus.BLOCKED || user.getStatus() == UserStatus.SUSPENDED) {
            throw new AccountDisabledException("Your account is currently " + user.getStatus());
        }

        // Ensure verification flag stays synced
        boolean dirty = false;
        if (channel == OtpChannel.EMAIL && !user.isEmailVerified()) {
            user.setEmailVerified(true);
            dirty = true;
        } else if (channel == OtpChannel.SMS && !user.isMobileVerified()) {
            user.setMobileVerified(true);
            dirty = true;
        }
        if (dirty) {
            user = userDao.saveAndFlush(user);
        }

        logger.info("Authenticated userId={} via {}", user.getUserId(), channel);

        AuthResponse response = new AuthResponse();
        response.setAccessToken(jwtService.generateToken(user));
        response.setUser(toUserResponse(user));
        return response;
    }

    @Override
    @Transactional
    public UserResponse verifyContact(UUID userId, VerifyContactRequest request) {
        User user = userDao.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        if (user.getStatus() == UserStatus.DEACTIVATED) {
            throw new UserNotFoundException("User with userId " + userId + " not found");
        }
        if (user.getStatus() == UserStatus.BLOCKED || user.getStatus() == UserStatus.SUSPENDED) {
            throw new AccountDisabledException("Your account is currently " + user.getStatus());
        }

        OtpChannel channel = request.getChannel();
        String target = otpService.normalizeAndValidateTarget(channel, request.getTarget());

        // 1. Verify OTP first (REQUIRES_NEW so attempt count persists)
        otpService.verifyOtp(channel, target, OtpPurpose.ADD_CONTACT, request.getOtp());

        // 2. Check uniqueness and attach contact
        if (channel == OtpChannel.EMAIL) {
            if (!target.equalsIgnoreCase(user.getEmail()) && userDao.existsByEmail(target)) {
                throw new DuplicateEmailException("Another account already uses this email.");
            }
            user.setEmail(target);
            user.setEmailVerified(true);
        } else {
            if (!target.equals(user.getMobileNumber()) && userDao.existsByMobileNumber(target)) {
                throw new DuplicateMobileNumberException("Another account already uses this mobile number.");
            }
            user.setMobileNumber(target);
            user.setMobileVerified(true);
        }

        User updatedUser = userDao.saveAndFlush(user);
        logger.info("Verified and attached {} for userId={}", channel, userId);
        return toUserResponse(updatedUser);
    }

    private UserResponse toUserResponse(User user) {
        UserResponse userResponse = new UserResponse();
        userResponse.setUserId(user.getUserId());
        userResponse.setFirstName(user.getFirstName());
        userResponse.setLastName(user.getLastName());
        userResponse.setEmail(user.getEmail());
        userResponse.setMobileNumber(user.getMobileNumber());
        userResponse.setEmailVerified(user.isEmailVerified());
        userResponse.setMobileVerified(user.isMobileVerified());
        userResponse.setBio(user.getBio());
        userResponse.setHomeHub(user.getHomeHub());
        userResponse.setAvatarUrl(user.getAvatarUrl());
        userResponse.setRole(user.getRole());
        userResponse.setStatus(user.getStatus());
        userResponse.setCreatedAt(user.getCreatedAt());
        userResponse.setUpdatedAt(user.getUpdatedAt());
        return userResponse;
    }
}
