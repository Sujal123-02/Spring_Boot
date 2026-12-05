package com.springrest.identity.controller;

import com.springrest.identity.dto.CreateUserRequest;
import com.springrest.identity.dto.UpdateUserRequest;
import com.springrest.identity.dto.UserResponse;
import com.springrest.identity.entity.User;
import com.springrest.identity.service.UserService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/user")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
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
    public UserResponse updateUser(@RequestBody UpdateUserRequest updateUserRequest, @PathVariable UUID userId) {
        return userService.updateUser(updateUserRequest, userId);
    }

    @DeleteMapping("/{userId}")
    public void deleteById(@PathVariable UUID userId) {
        userService.deleteById(userId);
    }
}
