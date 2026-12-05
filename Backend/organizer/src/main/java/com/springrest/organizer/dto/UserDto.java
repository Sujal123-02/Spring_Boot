package com.springrest.organizer.dto;

import com.springrest.organizer.enums.Role;
import com.springrest.organizer.enums.UserStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class UserDto {
    private UUID userId;
    private String firstName;
    private String lastName;
    private String email;
    private String mobileNumber;
    private Role role;
    private UserStatus status;
    private Instant createdAt;
    private Instant updatedAt;
}
