package com.jetbrains.community.dto;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class PollResponse {
    private UUID pollId;
    private UUID clubId;
    private String city;
    private String question;
    private String createdByName;
    private Instant createdAt;
    private UUID userVotedOptionId;
    private Integer totalVotes;
    private List<OptionResponse> options;

    @Data
    @Builder
    public static class OptionResponse {
        private UUID optionId;
        private String label;
        private Integer votes;
    }
}
