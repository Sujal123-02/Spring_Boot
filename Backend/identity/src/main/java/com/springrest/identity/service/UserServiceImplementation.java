package com.springrest.identity.service;

import com.springrest.identity.repository.UserDao;
import com.springrest.identity.dto.CreateUserRequest;
import com.springrest.identity.dto.UpdateUserRequest;
import com.springrest.identity.dto.UserResponse;
import com.springrest.identity.entity.User;
import com.springrest.identity.enums.Role;
import com.springrest.identity.enums.UserStatus;
import com.springrest.identity.exceptionHandling.DuplicateEmailException;
import com.springrest.identity.exceptionHandling.DuplicateMobileNumberException;
import com.springrest.identity.exceptionHandling.UserNotFoundException;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class UserServiceImplementation implements UserService {

    private static final Logger logger = LoggerFactory.getLogger(UserServiceImplementation.class);
    private final UserDao userDao;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImplementation(UserDao userDao, PasswordEncoder passwordEncoder) {
        this.userDao = userDao;
        this.passwordEncoder = passwordEncoder;
    }

    private UserResponse UserToUserResponse(User user) {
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

    @Override
    public UserResponse findById(UUID userId) {
        User user = userDao.findById(userId).orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        if (!user.getStatus().equals(UserStatus.DEACTIVATED)) {
            return UserToUserResponse(user);
        } else {
            throw new UserNotFoundException("User with userId " + user.getUserId() + " not found");
        }
    }

    @Override
    public List<UserResponse> findAll() {
        List<User> users = userDao.findAll();
        List<UserResponse> userResponseList = new ArrayList<>();
        for (User user : users) {
            if (!user.getStatus().equals(UserStatus.DEACTIVATED)) {
                UserResponse userResponse = UserToUserResponse(user);
                userResponseList.add(userResponse);
            }
        }
        return userResponseList;
    }

    @Override
    @Transactional
    public UserResponse save(CreateUserRequest createUserRequest) {
        if (createUserRequest.getEmail() == null) {
            throw new IllegalArgumentException("Email cannot be null");
        }
        if (createUserRequest.getMobileNumber() == null) {
            throw new IllegalArgumentException("Mobile number cannot be null");
        }
        if (userDao.existsByEmail(createUserRequest.getEmail().trim().toLowerCase())) {
            throw new DuplicateEmailException("Email already exists");
        } else if (userDao.existsByMobileNumber(createUserRequest.getMobileNumber().trim())) {
            throw new DuplicateMobileNumberException("Mobile number already exists");
        } else {
            User user = new User();
            user.setFirstName(createUserRequest.getFirstName());
            user.setLastName(createUserRequest.getLastName());
            user.setEmail(createUserRequest.getEmail().trim().toLowerCase());
            user.setMobileNumber(createUserRequest.getMobileNumber().trim());
            user.setAge(createUserRequest.getAge());
            user.setPasswordHash(passwordEncoder.encode(createUserRequest.getPassword()));
            User savedUser = userDao.saveAndFlush(user);

            return UserToUserResponse(savedUser);
        }
    }

    @Transactional
    @Override
    public UserResponse updateUser(UpdateUserRequest updateUserRequest, UUID userId) {
        User user = userDao.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        if (user.getStatus().equals(UserStatus.DEACTIVATED)) {
            throw new UserNotFoundException("User with userId " + userId + " not found");
        }

        String requestedEmail = updateUserRequest.getEmail() != null
                ? updateUserRequest.getEmail().trim().toLowerCase()
                : null;
        String requestedMobile = updateUserRequest.getMobileNumber() != null
                ? updateUserRequest.getMobileNumber().trim().replaceAll("^\\+91\\s*", "")
                : null;

        if (requestedEmail != null
                && !Objects.equals(user.getEmail(), requestedEmail)
                && userDao.existsByEmail(requestedEmail)) {
            throw new DuplicateEmailException("Email already exists");
        }
        if (requestedMobile != null
                && !Objects.equals(user.getMobileNumber(), requestedMobile)
                && userDao.existsByMobileNumber(requestedMobile)) {
            throw new DuplicateMobileNumberException("Mobile number already exists");
        }

        if (updateUserRequest.getFirstName() != null) {
            user.setFirstName(updateUserRequest.getFirstName().trim());
        }
        if (updateUserRequest.getLastName() != null) {
            user.setLastName(updateUserRequest.getLastName().trim());
        }
        if (requestedEmail != null) {
            user.setEmail(requestedEmail);
        }
        if (requestedMobile != null) {
            user.setMobileNumber(requestedMobile);
        }
        if (updateUserRequest.getBio() != null) {
            user.setBio(updateUserRequest.getBio().trim());
        }
        if (updateUserRequest.getHomeHub() != null) {
            user.setHomeHub(updateUserRequest.getHomeHub().trim());
        }
        if (updateUserRequest.getAge() != null) {
            user.setAge(updateUserRequest.getAge());
        }
        if (updateUserRequest.getAvatarUrl() != null) {
            user.setAvatarUrl(updateUserRequest.getAvatarUrl().trim());
        }

        User updatedUser = userDao.saveAndFlush(user);
        return UserToUserResponse(updatedUser);
    }

    @Transactional
    @Override
    public UserResponse promoteToOrganizer(UUID userId) {
        User user = userDao.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        if (user.getStatus().equals(UserStatus.DEACTIVATED)) {
            throw new UserNotFoundException("User with userId " + userId + " not found");
        }
        if (user.getRole() != Role.ORGANIZER && user.getRole() != Role.ADMIN) {
            user.setRole(Role.ORGANIZER);
            user = userDao.saveAndFlush(user);
        }
        return UserToUserResponse(user);
    }

    @Transactional
    @Override
    public void deleteById(UUID userId) {
        User user = userDao.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User with userId " + userId + " not found"));
        user.setStatus(UserStatus.DEACTIVATED);
        userDao.save(user);
    }
}
