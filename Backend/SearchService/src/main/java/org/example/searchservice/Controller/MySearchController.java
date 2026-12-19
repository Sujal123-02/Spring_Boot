package org.example.searchservice.Controller;

import lombok.RequiredArgsConstructor;
import org.example.searchservice.Dto.ActivitySearchRequest;
import org.example.searchservice.Dto.ActivitySearchResponse;
import org.example.searchservice.Service.ActivitySearchService;
import org.example.searchservice.entity.ActivitySearch;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class MySearchController {
    private final ActivitySearchService searchService;

    @GetMapping
    public ResponseEntity<List<ActivitySearchResponse>> searchActivities(
            @ModelAttribute ActivitySearchRequest request
    ) {
        List<ActivitySearchResponse> results =
                searchService.searchActivities(request);

        return ResponseEntity.ok(results);
    }


}
