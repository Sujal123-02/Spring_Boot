package com.springrest.identity.controller;

import com.springrest.identity.dto.*;
import com.springrest.identity.service.SavedGuestService;
import com.springrest.identity.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/user")
public class UserController {
    private final UserService userService;
    private final SavedGuestService savedGuestService;

    public UserController(UserService userService, SavedGuestService savedGuestService) {
        this.userService = userService;
        this.savedGuestService = savedGuestService;
    }

    private void ensureOwner(Authentication authentication, UUID userId) {
        if (authentication == null || !userId.equals(authentication.getPrincipal())) {
            throw new AccessDeniedException("You do not have permission to access this resource.");
        }
    }

    @GetMapping
    public List<UserResponse> findAll() {
        return userService.findAll();
    }

    @GetMapping("/{userId}")
    public UserResponse findById(@PathVariable UUID userId) {
        return userService.findById(userId);
    }

    @PostMapping
    public UserResponse save(@RequestBody CreateUserRequest createUserRequest) {
        return userService.save(createUserRequest);
    }

    @PutMapping("/{userId}")
    public UserResponse updateUser(
            @Valid @RequestBody UpdateUserRequest updateUserRequest,
            @PathVariable UUID userId,
            Authentication authentication
    ) {
        ensureOwner(authentication, userId);
        return userService.updateUser(updateUserRequest, userId);
    }

    @DeleteMapping("/{userId}")
    public void deleteById(@PathVariable UUID userId, Authentication authentication) {
        ensureOwner(authentication, userId);
        userService.deleteById(userId);
    }

    @RequestMapping(value = "/{userId}/promote-organizer", method = {RequestMethod.POST, RequestMethod.PATCH})
    public UserResponse promoteToOrganizer(@PathVariable UUID userId) {
        return userService.promoteToOrganizer(userId);
    }

    @GetMapping("/{userId}/guests")
    public ResponseEntity<List<SavedGuestResponse>> findGuests(
            @PathVariable UUID userId,
            Authentication authentication
    ) {
        ensureOwner(authentication, userId);
        return ResponseEntity.ok(savedGuestService.findByUserId(userId));
    }

    @PostMapping("/{userId}/guests")
    public ResponseEntity<SavedGuestResponse> addGuest(
            @PathVariable UUID userId,
            @Valid @RequestBody SavedGuestRequest request,
            Authentication authentication
    ) {
        ensureOwner(authentication, userId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedGuestService.save(userId, request));
    }

    @PutMapping("/{userId}/guests/{savedGuestId}")
    public ResponseEntity<SavedGuestResponse> updateGuest(
            @PathVariable UUID userId,
            @PathVariable UUID savedGuestId,
            @Valid @RequestBody SavedGuestRequest request,
            Authentication authentication
    ) {
        ensureOwner(authentication, userId);
        return ResponseEntity.ok(savedGuestService.update(userId, savedGuestId, request));
    }

    @DeleteMapping("/{userId}/guests/{savedGuestId}")
    public ResponseEntity<Void> deleteGuest(
            @PathVariable UUID userId,
            @PathVariable UUID savedGuestId,
            Authentication authentication
    ) {
        ensureOwner(authentication, userId);
        savedGuestService.delete(userId, savedGuestId);
        return ResponseEntity.noContent().build();
    }
}
