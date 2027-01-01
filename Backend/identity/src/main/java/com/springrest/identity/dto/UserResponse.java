package com.springrest.identity.dto;

import com.springrest.identity.enums.Role;
import com.springrest.identity.enums.UserStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class UserResponse {
    private UUID userId;
    private String firstName;
    private String lastName;
    private String email;
    private String mobileNumber;
    private boolean emailVerified;
    private boolean mobileVerified;
    private String bio;
    private String homeHub;
    private Integer age;
    private String avatarUrl;
    private Role role;
    private UserStatus status;
    private Instant createdAt;
    private Instant updatedAt;
}
