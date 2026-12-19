package org.example.analyticsservice.Services;

import org.example.analyticsservice.Dto.*;

import java.time.LocalDate;

public interface AnalyticsService {

    DashboardResponse getDashboard();

    UserAnalyticsResponse getUserAnalytics(LocalDate startDate, LocalDate endDate);

    ActivityAnalyticsResponse getActivityAnalytics();

    BookingAnalyticsResponse getBookingAnalytics();

    RevenueAnalyticsResponse getRevenueAnalytics(LocalDate startDate, LocalDate endDate);

    OrganizerAnalyticsResponse getOrganizerAnalytics();
}
