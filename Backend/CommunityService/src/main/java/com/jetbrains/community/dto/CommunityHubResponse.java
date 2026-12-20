package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class CommunityHubResponse {
    private List<ClubResponse> clubs;
    private List<PollResponse> polls;
    private List<ActivityItem> recentActivity;
    private List<FieldNoteItem> fieldNotes;

    @Data
    @Builder
    public static class ActivityItem {
        private UUID postId;
        private UUID clubId;
        private String clubSlug;
        private String clubName;
        private String city;
        private String authorName;
        private String tag;
        private String content;
        private Instant createdAt;
    }

    @Data
    @Builder
    public static class FieldNoteItem {
        private String id;
        private String clubSlug;
        private String clubName;
        private String city;
        private String dateLabel;
        private String image;
        private String moment;
        private Integer attendeeCount;
    }
}
