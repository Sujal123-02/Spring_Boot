package com.jetbrains.booking.DTO.response;

import com.jetbrains.booking.enums.BookingStatus;
import com.jetbrains.booking.enums.TicketStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketVerifyResponse {
    private boolean valid;
    private String outcome;
    private String message;
    private UUID ticketId;
    private UUID bookingId;
    private UUID sessionId;
    private UUID activityId;
    private List<Attendee> attendees;
    private UUID userId;
    private String guestName;
    private String experienceTitle;
    private LocalDateTime sessionStartTime;
    private String passCode;
    private BookingStatus bookingStatus;
    private TicketStatus ticketStatus;
    private LocalDateTime checkedInAt;
}
