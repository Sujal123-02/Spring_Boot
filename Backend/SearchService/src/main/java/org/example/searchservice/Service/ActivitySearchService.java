package org.example.searchservice.Service;


import org.example.searchservice.Dto.ActivitySearchRequest;
import org.example.searchservice.Dto.ActivitySearchResponse;

import java.util.List;

public interface ActivitySearchService {
    List<ActivitySearchResponse> searchActivities(ActivitySearchRequest request);
}
