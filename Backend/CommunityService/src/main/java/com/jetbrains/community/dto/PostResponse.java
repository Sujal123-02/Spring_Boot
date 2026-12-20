package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class PostResponse {
    private UUID postId;
    private UUID clubId;
    private UUID authorId;
    private String authorName;
    private String tag;
    private String content;
    private Integer likesCount;
    private Boolean likedByMe;
    private Boolean isPinned;
    private Instant createdAt;
    private List<ReplyResponse> replies;

    @Data
    @Builder
    public static class ReplyResponse {
        private UUID replyId;
        private UUID postId;
        private UUID authorId;
        private String authorName;
        private String content;
        private Instant createdAt;
    }
}
