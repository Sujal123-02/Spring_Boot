package org.example.searchservice.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.searchservice.Dao.ActivitySearchDao;
import org.example.searchservice.Dto.ActivitySearchRequest;
import org.example.searchservice.Dto.ActivitySearchResponse;
import org.example.searchservice.entity.ActivitySearch;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActivitySearchServiceImpl implements ActivitySearchService {

    private final ActivitySearchDao activitySearchDao;

    private ActivitySearchResponse convertToResponse(ActivitySearch activity) {

        ActivitySearchResponse response = new ActivitySearchResponse();

        response.setActivityId(activity.getActivityId());
        response.setOrganizerId(activity.getOrganizerId());
        response.setTitle(activity.getTitle());
        response.setDescription(activity.getDescription());
        response.setCategoryName(activity.getCategoryName());
        response.setVenueName(activity.getVenueName());
        response.setCity(activity.getCity());
        response.setStartTime(activity.getStartTime());
        response.setEndTime(activity.getEndTime());
        response.setPrice(activity.getPrice());
        response.setAvailableSeats(activity.getAvailableSeats());

        return response;
    }

    @Override
    public List<ActivitySearchResponse> searchActivities(ActivitySearchRequest request) {

        log.info("Activity search started");

        log.info("Search filters - Keyword: {}, Category: {}, City: {}, Min Price: {}, Max Price: {}",
                request.getKeyword(),
                request.getCategoryName(),
                request.getCity(),
                request.getMinPrice(),
                request.getMaxPrice());

        List<ActivitySearch> activities = activitySearchDao.findAll();

        log.info("Total activities retrieved from database: {}", activities.size());

        List<ActivitySearchResponse> results = activities.stream()

                // Search by keyword
                .filter(activity ->
                        request.getKeyword() == null ||
                                activity.getTitle().toLowerCase()
                                        .contains(request.getKeyword().toLowerCase()) ||
                                activity.getDescription().toLowerCase()
                                        .contains(request.getKeyword().toLowerCase())
                )

                // Filter by category
                .filter(activity ->
                        request.getCategoryName() == null ||
                                activity.getCategoryName().equalsIgnoreCase(request.getCategoryName())
                )

                // Filter by city
                .filter(activity ->
                        request.getCity() == null ||
                                activity.getCity().equalsIgnoreCase(request.getCity())
                )

                // Filter by minimum price
                .filter(activity ->
                        request.getMinPrice() == null ||
                                activity.getPrice().compareTo(request.getMinPrice()) >= 0
                )

                // Filter by maximum price
                .filter(activity ->
                        request.getMaxPrice() == null ||
                                activity.getPrice().compareTo(request.getMaxPrice()) <= 0
                )

                // Filter by start time
                .filter(activity ->
                        request.getStartTime() == null ||
                                !activity.getStartTime().isBefore(request.getStartTime())
                )

                // Filter by organizer
                .filter(activity ->
                        request.getOrganizerId() == null ||
                                activity.getOrganizerId().equals(request.getOrganizerId())
                )

                // Filter available activities
                .filter(activity ->
                        !Boolean.TRUE.equals(request.getAvailableOnly()) ||
                                activity.getAvailableSeats() > 0
                )

                // Convert Entity into Response DTO
                .map(this::convertToResponse)

                .toList();

        log.info("Matching activities found: {}", results.size());

        log.info("Activity search completed successfully");

        return results;
    }
}