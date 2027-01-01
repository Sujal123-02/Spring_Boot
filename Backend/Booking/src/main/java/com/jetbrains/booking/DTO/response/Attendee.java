package com.jetbrains.booking.DTO.response;

import java.time.Instant;
import java.util.UUID;

public record Attendee(

        UUID participantId,

        String name,

        boolean primary,

        Instant checkedInAt,

        boolean cancelled

) {
}