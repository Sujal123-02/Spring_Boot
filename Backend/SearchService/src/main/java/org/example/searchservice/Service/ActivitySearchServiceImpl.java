package org.example.searchservice.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.example.searchservice.Dao.ActivitySearchDao;
import org.example.searchservice.Dto.ActivitySearchRequest;
import org.example.searchservice.Dto.ActivitySearchResponse;
import org.example.searchservice.Exception.InvalidSearchRequestException;
import org.example.searchservice.entity.ActivitySearch;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActivitySearchServiceImpl implements ActivitySearchService {

    private final ActivitySearchDao activitySearchDao;

    // Validate search request
    private void validateSearchRequest(ActivitySearchRequest request) {

        if (request == null) {
            throw new InvalidSearchRequestException(
                    "Search request cannot be null"
            );
        }

        if (request.getMinPrice() != null &&
                request.getMinPrice().compareTo(java.math.BigDecimal.ZERO) < 0) {

            throw new InvalidSearchRequestException(
                    "Minimum price cannot be negative"
            );
        }

        if (request.getMaxPrice() != null &&
                request.getMaxPrice().compareTo(java.math.BigDecimal.ZERO) < 0) {

            throw new InvalidSearchRequestException(
                    "Maximum price cannot be negative"
            );
        }

        if (request.getMinPrice() != null &&
                request.getMaxPrice() != null &&
                request.getMinPrice().compareTo(request.getMaxPrice()) > 0) {

            throw new InvalidSearchRequestException(
                    "Minimum price cannot be greater than maximum price"
            );
        }

        if (request.getStartTime() != null &&
                request.getStartTime().isBefore(java.time.LocalDateTime.now())) {

            throw new InvalidSearchRequestException(
                    "Search start time cannot be in the past"
            );
        }
    }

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

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private boolean containsIgnoreCase(String source, String needle) {
        return source != null && source.toLowerCase().contains(needle.toLowerCase());
    }

    @Override
    public List<ActivitySearchResponse> searchActivities(
            ActivitySearchRequest request) {

        log.info("Starting activity search");

        // Validate request before searching
        validateSearchRequest(request);

        List<ActivitySearch> activities = activitySearchDao.findAll();

        log.info("Total activities retrieved: {}", activities.size());

        String keyword = hasText(request.getKeyword()) ? request.getKeyword().trim() : null;
        String categoryName = hasText(request.getCategoryName()) ? request.getCategoryName().trim() : null;
        String city = hasText(request.getCity()) ? request.getCity().trim() : null;

        List<ActivitySearchResponse> results = activities.stream()

                .filter(activity -> keyword == null ||
                        containsIgnoreCase(activity.getTitle(), keyword) ||
                        containsIgnoreCase(activity.getDescription(), keyword))

                .filter(activity -> categoryName == null ||
                        (activity.getCategoryName() != null &&
                                activity.getCategoryName().equalsIgnoreCase(categoryName)))

                .filter(activity -> city == null ||
                        (activity.getCity() != null &&
                                activity.getCity().equalsIgnoreCase(city)))

                .filter(activity -> request.getMinPrice() == null ||
                        (activity.getPrice() != null &&
                                activity.getPrice().compareTo(request.getMinPrice()) >= 0))

                .filter(activity -> request.getMaxPrice() == null ||
                        (activity.getPrice() != null &&
                                activity.getPrice().compareTo(request.getMaxPrice()) <= 0))

                .filter(activity -> request.getStartTime() == null ||
                        (activity.getStartTime() != null &&
                                !activity.getStartTime().isBefore(request.getStartTime())))

                .filter(activity -> request.getOrganizerId() == null ||
                        request.getOrganizerId().equals(activity.getOrganizerId()))

                .filter(activity -> !Boolean.TRUE.equals(request.getAvailableOnly()) ||
                        (activity.getAvailableSeats() != null && activity.getAvailableSeats() > 0))

                .map(this::convertToResponse)
                .toList();

        log.info("Search completed. Matching activities: {}", results.size());

        return results;
    }
}