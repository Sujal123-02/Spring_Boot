package com.springrest.venue.dto;

import com.springrest.venue.enums.VenueStatus;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RequestChangeVenueStatus {
    VenueStatus venueStatus;
}

