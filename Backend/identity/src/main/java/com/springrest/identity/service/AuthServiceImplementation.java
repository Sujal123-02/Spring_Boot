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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;
import java.util.UUID;

@Service
public class AuthServiceImplementation implements AuthService {

    private static final Logger logger = LoggerFactory.getLogger(AuthServiceImplementation.class);

    private final OtpService otpService;
    private final UserDao userDao;
    private final JwtService jwtService;
    private final RestClient restClient;

    @Value("${google.oauth.client-id:}")
    private String googleClientId;

    public AuthServiceImplementation(OtpService otpService, UserDao userDao, JwtService jwtService) {
        this.otpService = otpService;
        this.userDao = userDao;
        this.jwtService = jwtService;
        this.restClient = RestClient.create();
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
    public AuthResponse authenticateWithGoogle(GoogleOAuthRequest request) {
        String configuredClientId = googleClientId != null ? googleClientId.trim() : "";
        if (configuredClientId.isEmpty()) {
            throw new IllegalArgumentException("Google OAuth is not configured on identity-service.");
        }

        String accessToken = request != null && request.getAccessToken() != null
                ? request.getAccessToken().trim()
                : "";
        String idToken = request != null && request.getIdToken() != null
                ? request.getIdToken().trim()
                : "";

        if (accessToken.isEmpty() && idToken.isEmpty()) {
            throw new IllegalArgumentException("Google authentication token is required.");
        }

        Map<String, Object> profile = fetchVerifiedGoogleProfile(accessToken, idToken, configuredClientId);

        Object emailRaw = profile.get("email");
        Object emailVerifiedRaw = profile.get("email_verified");
        String email = emailRaw != null ? String.valueOf(emailRaw).trim().toLowerCase() : "";
        boolean emailVerified = Boolean.TRUE.equals(emailVerifiedRaw)
                || "true".equalsIgnoreCase(String.valueOf(emailVerifiedRaw));

        if (email.isEmpty() || !emailVerified) {
            throw new IllegalArgumentException("Google account email could not be verified.");
        }

        String givenName = profile.get("given_name") != null ? String.valueOf(profile.get("given_name")).trim() : "";
        String familyName = profile.get("family_name") != null ? String.valueOf(profile.get("family_name")).trim() : "";
        String fullName = profile.get("name") != null ? String.valueOf(profile.get("name")).trim() : "";

        if (givenName.isEmpty()) {
            if (!fullName.isEmpty()) {
                int spaceIdx = fullName.indexOf(' ');
                givenName = spaceIdx > 0 ? fullName.substring(0, spaceIdx).trim() : fullName;
                if (familyName.isEmpty() && spaceIdx > 0) {
                    familyName = fullName.substring(spaceIdx + 1).trim();
                }
            } else {
                givenName = "Weekend";
            }
        }
        String firstName = truncate(givenName, 50);
        String lastName = truncate(familyName, 50);
        String picture = profile.get("picture") != null ? truncate(String.valueOf(profile.get("picture")).trim(), 500) : null;

        User user = userDao.findByEmail(email);
        if (user != null) {
            if (user.getStatus() == UserStatus.DEACTIVATED) {
                throw new AccountDisabledException("This account has been deactivated.");
            }
            if (user.getStatus() == UserStatus.BLOCKED || user.getStatus() == UserStatus.SUSPENDED) {
                throw new AccountDisabledException("Your account is currently " + user.getStatus());
            }

            boolean dirty = false;
            if (user.getStatus() == UserStatus.PENDING_VERIFICATION) {
                user.setStatus(UserStatus.ACTIVE);
                dirty = true;
            }
            if (!user.isEmailVerified()) {
                user.setEmailVerified(true);
                dirty = true;
            }
            if ((user.getAvatarUrl() == null || user.getAvatarUrl().isBlank()) && picture != null && !picture.isBlank()) {
                user.setAvatarUrl(picture);
                dirty = true;
            }
            if (dirty) {
                user = userDao.saveAndFlush(user);
            }
            logger.info("Authenticated existing userId={} via GOOGLE", user.getUserId());
        } else {
            user = new User();
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setEmail(email);
            user.setEmailVerified(true);
            user.setMobileNumber(null);
            user.setMobileVerified(false);
            if (picture != null && !picture.isBlank()) {
                user.setAvatarUrl(picture);
            }
            user.setRole(Role.USER);
            user.setStatus(UserStatus.ACTIVE);
            user = userDao.saveAndFlush(user);
            logger.info("Registered new USER userId={} via GOOGLE", user.getUserId());
        }

        AuthResponse response = new AuthResponse();
        response.setAccessToken(jwtService.generateToken(user));
        response.setUser(toUserResponse(user));
        return response;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> fetchVerifiedGoogleProfile(String accessToken, String idToken, String expectedClientId) {
        try {
            if (!accessToken.isEmpty()) {
                String tokenInfoUri = UriComponentsBuilder
                        .fromUriString("https://oauth2.googleapis.com/tokeninfo")
                        .queryParam("access_token", accessToken)
                        .toUriString();
                Map<String, Object> tokenInfo = restClient.get().uri(tokenInfoUri).retrieve().body(Map.class);
                if (tokenInfo == null || !matchesAudience(tokenInfo, expectedClientId)) {
                    throw new IllegalArgumentException("Invalid Google access token.");
                }
                Map<String, Object> userInfo = restClient.get()
                        .uri("https://www.googleapis.com/oauth2/v3/userinfo")
                        .header("Authorization", "Bearer " + accessToken)
                        .retrieve()
                        .body(Map.class);
                if (userInfo == null) {
                    throw new IllegalArgumentException("Could not load Google profile.");
                }
                return userInfo;
            }

            String idTokenInfoUri = UriComponentsBuilder
                    .fromUriString("https://oauth2.googleapis.com/tokeninfo")
                    .queryParam("id_token", idToken)
                    .toUriString();
            Map<String, Object> idTokenInfo = restClient.get().uri(idTokenInfoUri).retrieve().body(Map.class);
            if (idTokenInfo == null || !matchesAudience(idTokenInfo, expectedClientId)) {
                throw new IllegalArgumentException("Invalid Google ID token.");
            }
            String iss = idTokenInfo.get("iss") != null ? String.valueOf(idTokenInfo.get("iss")) : "";
            if (!"https://accounts.google.com".equals(iss) && !"accounts.google.com".equals(iss)) {
                throw new IllegalArgumentException("Invalid Google token issuer.");
            }
            return idTokenInfo;
        } catch (RestClientException ex) {
            logger.warn("Google OAuth verification failed: {}", ex.getMessage());
            throw new IllegalArgumentException("Google sign-in could not be verified. Please try again.");
        }
    }

    private boolean matchesAudience(Map<String, Object> tokenInfo, String expectedClientId) {
        String aud = tokenInfo.get("aud") != null ? String.valueOf(tokenInfo.get("aud")).trim() : "";
        String azp = tokenInfo.get("azp") != null ? String.valueOf(tokenInfo.get("azp")).trim() : "";
        return expectedClientId.equals(aud) || expectedClientId.equals(azp);
    }

    private String truncate(String val, int maxLen) {
        if (val == null) return "";
        return val.length() <= maxLen ? val : val.substring(0, maxLen);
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
        userResponse.setAge(user.getAge());
        userResponse.setAvatarUrl(user.getAvatarUrl());
        userResponse.setRole(user.getRole());
        userResponse.setStatus(user.getStatus());
        userResponse.setCreatedAt(user.getCreatedAt());
        userResponse.setUpdatedAt(user.getUpdatedAt());
        return userResponse;
    }
}
