package com.jetbrains.booking.Service;

import com.jetbrains.booking.DTO.request.TicketVerifyRequest;
import com.jetbrains.booking.DTO.response.TicketResponse;
import com.jetbrains.booking.DTO.response.TicketVerifyResponse;
import com.jetbrains.booking.entity.Booking;

import java.util.UUID;

public interface TicketService {

    TicketResponse generateTicketForConfirmedBooking(Booking booking);

    TicketResponse getTicketByBookingId(UUID bookingId);

    byte[] getQrImageByBookingId(UUID bookingId);

    TicketVerifyResponse verifyTicket(TicketVerifyRequest request);

    TicketVerifyResponse checkInTicket(TicketVerifyRequest request);

    TicketVerifyResponse scanAndCheckIn(TicketVerifyRequest request);

    void cancelTicketByBookingId(UUID bookingId);
}
