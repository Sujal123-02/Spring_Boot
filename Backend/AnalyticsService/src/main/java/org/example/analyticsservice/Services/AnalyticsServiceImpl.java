package org.example.analyticsservice.Services;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.analyticsservice.Dao.OrganizerAnalyticsDao;
import org.example.analyticsservice.Dao.PlatformAnalyticsDao;
import org.example.analyticsservice.Dto.*;
import org.example.analyticsservice.Entities.OrganizerAnalytics;
import org.example.analyticsservice.Entities.PlatformAnalytics;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnalyticsServiceImpl implements AnalyticsService {

    private final PlatformAnalyticsDao platformAnalyticsDao;
    private final OrganizerAnalyticsDao organizerAnalyticsDao;
    private final RestClient.Builder restClientBuilder;

    @Value("${services.identity.url}")
    private String identityUrl;

    @Value("${services.organizer.url}")
    private String organizerUrl;

    @Value("${services.payment.url}")
    private String paymentUrl;

    @Value("${services.experience.url}")
    private String experienceUrl;

    @Value("${services.booking.url}")
    private String bookingUrl;

    @Override
    public DashboardResponse getDashboard() {
        log.info("Generating overall platform analytics dashboard");

        UserAnalyticsResponse users = getUserAnalytics(null, null);
        OrganizerAnalyticsResponse organizers = getOrganizerAnalytics();
        ActivityAnalyticsResponse activities = getActivityAnalytics();
        BookingAnalyticsResponse bookings = getBookingAnalytics();
        RevenueAnalyticsResponse revenue = getRevenueAnalytics(null, null);

        savePlatformSnapshot(users, organizers, activities, bookings, revenue);

        return DashboardResponse.builder()
                .totalUsers(users.getTotalUsers())
                .totalOrganizers(organizers.getTotalOrganizers())
                .verifiedOrganizers(organizers.getVerifiedOrganizers())
                .totalActivities(activities.getTotalActivities())
                .totalBookings(bookings.getTotalBookings())
                .confirmedBookings(bookings.getConfirmedBookings())
                .cancelledBookings(bookings.getCancelledBookings())
                .totalRevenue(revenue.getTotalSuccessfulPaymentAmount())
                .totalRefunded(revenue.getTotalRefundedAmount())
                .netRevenue(revenue.getNetRevenue())
                .generatedAt(LocalDateTime.now())
                .build();
    }

    @Override
    public UserAnalyticsResponse getUserAnalytics(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);
        log.info("Fetching user analytics (startDate={}, endDate={})", startDate, endDate);
        List<ExternalUserDto> users = fetchList(identityUrl + "/user", new ParameterizedTypeReference<>() {}, "IdentityService");

        long totalUsers = users.size();
        long activeUsers = users.stream()
                .filter(u -> "ACTIVE".equalsIgnoreCase(u.getStatus()))
                .count();

        long usersInPeriod = users.stream()
                .filter(u -> u.getCreatedAt() != null)
                .filter(u -> isWithinRange(u.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate(), startDate, endDate))
                .count();

        Map<String, Long> trends = users.stream()
                .filter(u -> u.getCreatedAt() != null)
                .collect(Collectors.groupingBy(
                        u -> u.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate().toString(),
                        TreeMap::new,
                        Collectors.counting()
                ));

        return UserAnalyticsResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .usersInPeriod(usersInPeriod)
                .registrationTrends(trends)
                .build();
    }

    @Override
    public ActivityAnalyticsResponse getActivityAnalytics() {
        log.info("Fetching activity analytics");
        List<ExternalActivityDto> activities = fetchList(experienceUrl + "/experience", new ParameterizedTypeReference<>() {}, "ExperienceService");
        List<ExternalBookingDto> bookings = fetchList(bookingUrl + "/booking", new ParameterizedTypeReference<>() {}, "BookingService");

        long total = activities.size();
        long published = activities.stream()
                .filter(a -> "PUBLISHED".equalsIgnoreCase(a.getStatus()))
                .count();
        long pending = activities.stream()
                .filter(a -> "PENDING".equalsIgnoreCase(a.getStatus()) || "DRAFT".equalsIgnoreCase(a.getStatus()))
                .count();

        Map<String, Long> byCategory = activities.stream()
                .filter(a -> a.getCategoryName() != null)
                .collect(Collectors.groupingBy(ExternalActivityDto::getCategoryName, Collectors.counting()));

        Map<String, Long> byCity = activities.stream()
                .filter(a -> a.getCity() != null)
                .collect(Collectors.groupingBy(ExternalActivityDto::getCity, Collectors.counting()));

        Map<UUID, String> titleById = activities.stream()
                .filter(a -> a.getExperienceId() != null && a.getTitle() != null)
                .collect(Collectors.toMap(ExternalActivityDto::getExperienceId, ExternalActivityDto::getTitle, (a, b) -> a));

        Map<String, Long> popular = bookings.stream()
                .filter(b -> b.getExperienceId() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .collect(Collectors.groupingBy(
                        b -> titleById.getOrDefault(b.getExperienceId(), b.getExperienceId().toString()),
                        Collectors.counting()
                ));

        return ActivityAnalyticsResponse.builder()
                .totalActivities(total)
                .publishedActivities(published)
                .pendingActivities(pending)
                .activitiesByCategory(byCategory)
                .activitiesByCity(byCity)
                .mostPopularActivities(popular)
                .build();
    }

    @Override
    public BookingAnalyticsResponse getBookingAnalytics() {
        log.info("Fetching booking analytics");
        List<ExternalBookingDto> bookings = fetchList(bookingUrl + "/booking", new ParameterizedTypeReference<>() {}, "BookingService");

        long total = bookings.size();
        long confirmed = bookings.stream()
                .filter(b -> "CONFIRMED".equalsIgnoreCase(b.getStatus()))
                .count();
        long pending = bookings.stream()
                .filter(b -> "PENDING".equalsIgnoreCase(b.getStatus()))
                .count();
        long cancelled = bookings.stream()
                .filter(b -> "CANCELLED".equalsIgnoreCase(b.getStatus()))
                .count();

        Map<String, Long> trends = bookings.stream()
                .filter(b -> b.getCreatedAt() != null)
                .collect(Collectors.groupingBy(
                        b -> b.getCreatedAt().toLocalDate().toString(),
                        TreeMap::new,
                        Collectors.counting()
                ));

        Map<String, Long> mostBooked = bookings.stream()
                .filter(b -> b.getExperienceId() != null && !"CANCELLED".equalsIgnoreCase(b.getStatus()))
                .collect(Collectors.groupingBy(b -> b.getExperienceId().toString(), Collectors.counting()));

        return BookingAnalyticsResponse.builder()
                .totalBookings(total)
                .confirmedBookings(confirmed)
                .pendingBookings(pending)
                .cancelledBookings(cancelled)
                .bookingTrends(trends)
                .mostBookedActivities(mostBooked)
                .build();
    }

    @Override
    public RevenueAnalyticsResponse getRevenueAnalytics(LocalDate startDate, LocalDate endDate) {
        validateDateRange(startDate, endDate);
        log.info("Fetching revenue analytics (startDate={}, endDate={})", startDate, endDate);
        List<ExternalPaymentDto> payments = fetchList(paymentUrl + "/payment", new ParameterizedTypeReference<>() {}, "PaymentService");
        List<ExternalRefundDto> refunds = fetchList(paymentUrl + "/refund", new ParameterizedTypeReference<>() {}, "PaymentService(Refund)");

        // Deduplicate by paymentId and count only SUCCESS payments (never FAILED/CANCELLED)
        List<ExternalPaymentDto> successfulPayments = payments.stream()
                .filter(p -> p.getPaymentId() != null && p.getAmount() != null)
                .filter(p -> "SUCCESS".equalsIgnoreCase(p.getPaymentStatus()) || "REFUNDED".equalsIgnoreCase(p.getPaymentStatus()))
                .filter(p -> {
                    LocalDate date = (p.getPaidAt() != null ? p.getPaidAt() : p.getCreatedAt()) != null
                            ? (p.getPaidAt() != null ? p.getPaidAt() : p.getCreatedAt()).toLocalDate()
                            : null;
                    return isWithinRange(date, startDate, endDate);
                })
                .collect(Collectors.collectingAndThen(
                        Collectors.toMap(ExternalPaymentDto::getPaymentId, p -> p, (a, b) -> a),
                        m -> new ArrayList<>(m.values())
                ));

        BigDecimal totalSuccessAmount = successfulPayments.stream()
                .map(ExternalPaymentDto::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Set<UUID> validPaymentIds = successfulPayments.stream()
                .map(ExternalPaymentDto::getPaymentId)
                .collect(Collectors.toSet());

        BigDecimal totalRefunded = refunds.stream()
                .filter(r -> r.getAmount() != null && "SUCCESS".equalsIgnoreCase(r.getRefundStatus()))
                .filter(r -> startDate == null && endDate == null || validPaymentIds.contains(r.getPaymentId()))
                .map(ExternalRefundDto::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal netRevenue = totalSuccessAmount.subtract(totalRefunded);

        Map<String, BigDecimal> trends = new TreeMap<>();
        for (ExternalPaymentDto p : successfulPayments) {
            LocalDateTime ts = p.getPaidAt() != null ? p.getPaidAt() : p.getCreatedAt();
            if (ts != null) {
                String day = ts.toLocalDate().toString();
                trends.merge(day, p.getAmount(), BigDecimal::add);
            }
        }

        return RevenueAnalyticsResponse.builder()
                .totalSuccessfulPaymentAmount(totalSuccessAmount)
                .totalRefundedAmount(totalRefunded)
                .netRevenue(netRevenue)
                .revenueTrends(trends)
                .build();
    }

    @Override
    public OrganizerAnalyticsResponse getOrganizerAnalytics() {
        log.info("Fetching organizer analytics");
        List<ExternalOrganizerDto> organizers = fetchList(organizerUrl + "/organizer", new ParameterizedTypeReference<>() {}, "OrganizerService");
        List<ExternalActivityDto> activities = fetchList(experienceUrl + "/experience", new ParameterizedTypeReference<>() {}, "ExperienceService");
        List<ExternalBookingDto> bookings = fetchList(bookingUrl + "/booking", new ParameterizedTypeReference<>() {}, "BookingService");

        long total = organizers.size();
        long verified = organizers.stream()
                .filter(o -> "VERIFIED".equalsIgnoreCase(o.getVerificationStatus()))
                .count();
        long pending = organizers.stream()
                .filter(o -> "PENDING".equalsIgnoreCase(o.getVerificationStatus()))
                .count();

        Map<UUID, Long> activityCount = activities.stream()
                .filter(a -> a.getOrganizerId() != null)
                .collect(Collectors.groupingBy(ExternalActivityDto::getOrganizerId, Collectors.counting()));

        Map<UUID, Long> bookingCount = bookings.stream()
                .filter(b -> b.getOrganizerId() != null)
                .collect(Collectors.groupingBy(ExternalBookingDto::getOrganizerId, Collectors.counting()));

        saveOrganizerSnapshots(organizers, activityCount, bookingCount);

        return OrganizerAnalyticsResponse.builder()
                .totalOrganizers(total)
                .verifiedOrganizers(verified)
                .pendingOrganizerVerifications(pending)
                .organizerWiseActivityCount(activityCount)
                .organizerWiseBookingCount(bookingCount)
                .build();
    }

    private <T> List<T> fetchList(String url, ParameterizedTypeReference<List<T>> typeRef, String serviceName) {
        try {
            List<T> result = restClientBuilder.build()
                    .get()
                    .uri(url)
                    .retrieve()
                    .body(typeRef);
            return result != null ? result : Collections.emptyList();
        } catch (Exception ex) {
            log.warn("Could not fetch data from {} at {}: {}", serviceName, url, ex.getMessage());
            return Collections.emptyList();
        }
    }

    private void validateDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw new IllegalArgumentException("startDate cannot be after endDate");
        }
    }

    private boolean isWithinRange(LocalDate date, LocalDate startDate, LocalDate endDate) {
        if (startDate == null && endDate == null) {
            return true;
        }
        if (date == null) {
            return false;
        }
        boolean afterStart = startDate == null || !date.isBefore(startDate);
        boolean beforeEnd = endDate == null || !date.isAfter(endDate);
        return afterStart && beforeEnd;
    }

    private void savePlatformSnapshot(
            UserAnalyticsResponse users,
            OrganizerAnalyticsResponse organizers,
            ActivityAnalyticsResponse activities,
            BookingAnalyticsResponse bookings,
            RevenueAnalyticsResponse revenue
    ) {
        PlatformAnalytics snapshot = platformAnalyticsDao.findTopByOrderByLastUpdatedDesc()
                .orElse(new PlatformAnalytics());

        snapshot.setTotalUsers((int) users.getTotalUsers());
        snapshot.setTotalOrganizers((int) organizers.getTotalOrganizers());
        snapshot.setTotalActivities((int) activities.getTotalActivities());
        snapshot.setTotalBookings((int) bookings.getTotalBookings());
        snapshot.setTotalCancelledBookings((int) bookings.getCancelledBookings());
        snapshot.setTotalRevenue(revenue.getNetRevenue());

        platformAnalyticsDao.save(snapshot);
    }

    private void saveOrganizerSnapshots(
            List<ExternalOrganizerDto> organizers,
            Map<UUID, Long> activityCount,
            Map<UUID, Long> bookingCount
    ) {
        for (ExternalOrganizerDto org : organizers) {
            if (org.getOrganizerId() == null) {
                continue;
            }
            OrganizerAnalytics snapshot = organizerAnalyticsDao.findByOrganizerId(org.getOrganizerId())
                    .orElse(OrganizerAnalytics.builder().organizerId(org.getOrganizerId()).build());
            snapshot.setTotalActivities(activityCount.getOrDefault(org.getOrganizerId(), 0L).intValue());
            snapshot.setTotalBookings(bookingCount.getOrDefault(org.getOrganizerId(), 0L).intValue());
            organizerAnalyticsDao.save(snapshot);
        }
    }
}
