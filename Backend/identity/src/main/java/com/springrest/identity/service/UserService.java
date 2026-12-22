package com.springrest.identity.service;


import com.springrest.identity.dto.CreateUserRequest;
import com.springrest.identity.dto.UpdateUserRequest;
import com.springrest.identity.dto.UserResponse;
import com.springrest.identity.entity.User;

import java.util.List;
import java.util.UUID;

public interface UserService {
    UserResponse findById(UUID userId);
    List<UserResponse> findAll();
    UserResponse save(CreateUserRequest createUserRequest);
    UserResponse updateUser(UpdateUserRequest updateUserRequest, UUID userId);
    UserResponse promoteToOrganizer(UUID userId);
    void deleteById(UUID id);
}
