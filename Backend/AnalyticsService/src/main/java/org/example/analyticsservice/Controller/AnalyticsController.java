package org.example.analyticsservice.Controller;

import lombok.RequiredArgsConstructor;
import org.example.analyticsservice.Dto.*;
import org.example.analyticsservice.Services.AnalyticsService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardResponse> getDashboard() {
        return ResponseEntity.ok(analyticsService.getDashboard());
    }

    @GetMapping("/users")
    public ResponseEntity<UserAnalyticsResponse> getUserAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(analyticsService.getUserAnalytics(startDate, endDate));
    }

    @GetMapping("/activities")
    public ResponseEntity<ActivityAnalyticsResponse> getActivityAnalytics() {
        return ResponseEntity.ok(analyticsService.getActivityAnalytics());
    }

    @GetMapping("/bookings")
    public ResponseEntity<BookingAnalyticsResponse> getBookingAnalytics() {
        return ResponseEntity.ok(analyticsService.getBookingAnalytics());
    }

    @GetMapping("/revenue")
    public ResponseEntity<RevenueAnalyticsResponse> getRevenueAnalytics(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(analyticsService.getRevenueAnalytics(startDate, endDate));
    }

    @GetMapping("/organizers")
    public ResponseEntity<OrganizerAnalyticsResponse> getOrganizerAnalytics() {
        return ResponseEntity.ok(analyticsService.getOrganizerAnalytics());
    }
}
