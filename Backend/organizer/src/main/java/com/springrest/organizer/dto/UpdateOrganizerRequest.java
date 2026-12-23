package com.springrest.organizer.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UpdateOrganizerRequest {
    private String organizerName;
    private String description;
    private String city;
    private String logoUrl;
    private String instagramHandle;
    private String websiteUrl;
}
