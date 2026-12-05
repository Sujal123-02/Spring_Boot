package com.springrest.organizer.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
public class CreateOrganizerRequest {
    private UUID userId;
    private String organizerName;
    private String description;
}
