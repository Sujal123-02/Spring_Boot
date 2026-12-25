package com.springrest.identity.dto;

import com.springrest.identity.enums.RelationshipType;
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
public class SavedGuestResponse {
    private UUID savedGuestId;
    private UUID userId;
    private String fullName;
    private String mobileNumber;
    private String email;
    private Integer age;
    private RelationshipType relationshipType;
    private Instant createdAt;
    private Instant updatedAt;
}
