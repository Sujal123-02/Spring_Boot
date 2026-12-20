package com.springrest.identity.service;

import com.springrest.identity.config.NotificationClient;
import com.springrest.identity.dto.NotificationSendRequest;
import com.springrest.identity.dto.SendOtpRequest;
import com.springrest.identity.dto.SendOtpResponse;
import com.springrest.identity.entity.OtpVerification;
import com.springrest.identity.entity.User;
import com.springrest.identity.enums.OtpChannel;
import com.springrest.identity.enums.OtpPurpose;
import com.springrest.identity.enums.UserStatus;
import com.springrest.identity.exceptionHandling.*;
import com.springrest.identity.repository.OtpDao;
import com.springrest.identity.repository.UserDao;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.regex.Pattern;

@Service
public class OtpServiceImplementation implements OtpService {

    private static final Logger logger = LoggerFactory.getLogger(OtpServiceImplementation.class);

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern MOBILE_PATTERN =
            Pattern.compile("^(?!(\\d)\\1{9})[6-9]\\d{9}$");

    private static final int OTP_EXPIRY_SECONDS = 300; // 5 minutes
    private static final int RESEND_COOLDOWN_SECONDS = 30;
    private static final int MAX_ATTEMPTS = 5;

    private final OtpDao otpDao;
    private final UserDao userDao;
    private final NotificationClient notificationClient;
    private final PasswordEncoder passwordEncoder;
    private final SecureRandom secureRandom = new SecureRandom();

    public OtpServiceImplementation(OtpDao otpDao,
                                    UserDao userDao,
                                    NotificationClient notificationClient,
                                    PasswordEncoder passwordEncoder) {
        this.otpDao = otpDao;
        this.userDao = userDao;
        this.notificationClient = notificationClient;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public String normalizeAndValidateTarget(OtpChannel channel, String rawTarget) {
        if (channel == null) {
            throw new IllegalArgumentException("Channel is required");
        }
        if (rawTarget == null || rawTarget.isBlank()) {
            throw new IllegalArgumentException("Target is required");
        }

        if (channel == OtpChannel.EMAIL) {
            String email = rawTarget.trim().toLowerCase();
            if (email.length() > 150 || !EMAIL_PATTERN.matcher(email).matches()) {
                throw new IllegalArgumentException("Please enter a valid email address");
            }
            return email;
        }

        // SMS: strip optional +91 prefix and whitespace
        String mobile = rawTarget.trim().replaceAll("^\\+91\\s*", "");
        if (!MOBILE_PATTERN.matcher(mobile).matches()) {
            throw new IllegalArgumentException("Please enter a valid 10-digit mobile number");
        }
        return mobile;
    }

    @Override
    @Transactional
    public SendOtpResponse sendOtp(SendOtpRequest request) {
        OtpChannel channel = request.getChannel();
        OtpPurpose purpose = request.getPurpose();
        String target = normalizeAndValidateTarget(channel, request.getTarget());

        // 1. Validate account existence based on REGISTER / ADD_CONTACT vs LOGIN
        if (purpose == OtpPurpose.REGISTER || purpose == OtpPurpose.ADD_CONTACT) {
            if (channel == OtpChannel.EMAIL && userDao.existsByEmail(target)) {
                throw new DuplicateEmailException(
                        purpose == OtpPurpose.ADD_CONTACT
                                ? "Another account already uses this email."
                                : "Account already exists with this email. Please sign in.");
            }
            if (channel == OtpChannel.SMS && userDao.existsByMobileNumber(target)) {
                throw new DuplicateMobileNumberException(
                        purpose == OtpPurpose.ADD_CONTACT
                                ? "Another account already uses this mobile number."
                                : "Account already exists with this mobile number. Please sign in.");
            }
        } else {
            User existingUser = (channel == OtpChannel.EMAIL)
                    ? userDao.findByEmail(target)
                    : userDao.findByMobileNumber(target);

            if (existingUser == null || existingUser.getStatus() == UserStatus.DEACTIVATED) {
                throw new UserNotFoundException("No account found. Please create an account first.");
            }
            if (existingUser.getStatus() == UserStatus.BLOCKED || existingUser.getStatus() == UserStatus.SUSPENDED) {
                throw new AccountDisabledException("Your account is currently " + existingUser.getStatus());
            }
        }

        // 2. Enforce 30s resend cooldown
        OtpVerification latest = otpDao
                .findTopByTargetAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(target, channel, purpose);
        Instant now = Instant.now();
        if (latest != null && latest.getCreatedAt().plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(now)) {
            throw new OtpRateLimitException("Please wait " + RESEND_COOLDOWN_SECONDS + " seconds before requesting another code.");
        }

        // 3. Invalidate any older unconsumed OTPs and save the new hashed OTP
        otpDao.invalidateActiveOtps(target, channel, purpose);

        String rawOtp = String.format("%06d", secureRandom.nextInt(1_000_000));

        OtpVerification verification = new OtpVerification();
        verification.setTarget(target);
        verification.setChannel(channel);
        verification.setPurpose(purpose);
        verification.setOtpHash(passwordEncoder.encode(rawOtp));
        verification.setExpiresAt(now.plusSeconds(OTP_EXPIRY_SECONDS));
        otpDao.saveAndFlush(verification);

        // 4. Dispatch via NotificationService
        NotificationSendRequest notificationRequest = new NotificationSendRequest();
        notificationRequest.setRecipient(channel == OtpChannel.SMS ? "+91 " + target : target);
        notificationRequest.setNotificationType("OTP");
        notificationRequest.setChannel(channel);
        notificationRequest.setSubject(rawOtp+ " is your weekend OTP");
        notificationRequest.setMessage("Your Weekend verification code is " + rawOtp + ". It expires in 5 minutes.");

        notificationClient.sendOtp(notificationRequest);
        logger.info("Sent {} OTP for purpose={}", channel, purpose);

        SendOtpResponse response = new SendOtpResponse();
        response.setMessage("Verification code sent");
        response.setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
        response.setExpiresInSeconds(OTP_EXPIRY_SECONDS);
        return response;
    }

    @Override
    @Transactional(
            propagation = Propagation.REQUIRES_NEW,
            noRollbackFor = {InvalidOtpException.class, OtpRateLimitException.class}
    )
    public void verifyOtp(OtpChannel channel, String target, OtpPurpose purpose, String rawOtp) {
        String normalizedTarget = normalizeAndValidateTarget(channel, target);

        OtpVerification record = otpDao
                .findTopByTargetAndChannelAndPurposeAndConsumedFalseOrderByCreatedAtDesc(
                        normalizedTarget, channel, purpose
                );

        if (record == null) {
            throw new InvalidOtpException("No active verification code found. Please request a new code.");
        }

        if (Instant.now().isAfter(record.getExpiresAt())) {
            record.setConsumed(true);
            otpDao.save(record);
            throw new InvalidOtpException("Verification code has expired. Please request a new code.");
        }

        if (record.getAttemptCount() >= MAX_ATTEMPTS) {
            record.setConsumed(true);
            otpDao.save(record);
            throw new OtpRateLimitException("Too many invalid attempts. Please request a new code.");
        }

        if (!passwordEncoder.matches(rawOtp, record.getOtpHash())) {
            record.setAttemptCount(record.getAttemptCount() + 1);
            otpDao.save(record);
            throw new InvalidOtpException("Invalid verification code.");
        }

        record.setConsumed(true);
        otpDao.save(record);
    }
}