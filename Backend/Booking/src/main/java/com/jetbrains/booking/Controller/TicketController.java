package com.jetbrains.booking.Controller;

import com.jetbrains.booking.DTO.request.TicketVerifyRequest;
import com.jetbrains.booking.DTO.response.TicketResponse;
import com.jetbrains.booking.DTO.response.TicketVerifyResponse;
import com.jetbrains.booking.Service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @GetMapping("/{bookingId}")
    public ResponseEntity<TicketResponse> getTicketByBookingId(@PathVariable UUID bookingId) {
        return ResponseEntity.ok(ticketService.getTicketByBookingId(bookingId));
    }

    @GetMapping(value = "/{bookingId}/qr", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> getQrCode(@PathVariable UUID bookingId) {
        byte[] png = ticketService.getQrImageByBookingId(bookingId);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"ticket-" + bookingId + ".png\"")
                .body(png);
    }

    @PostMapping("/verify")
    public ResponseEntity<TicketVerifyResponse> verifyTicket(@Valid @RequestBody TicketVerifyRequest request) {
        return ResponseEntity.ok(ticketService.verifyTicket(request));
    }

    @PostMapping("/check-in")
    public ResponseEntity<TicketVerifyResponse> checkInTicket(@Valid @RequestBody TicketVerifyRequest request) {
        return ResponseEntity.ok(ticketService.checkInTicket(request));
    }
}
