package com.jetbrains.community.dto;

import com.jetbrains.community.entity.ClubWeekendRsvp;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class ClubWorkspaceResponse {
    private ClubResponse club;
    private List<ClubMemberResponse> members;
    private List<PostResponse> posts;
    private List<ClubWeekendRsvp> rsvps;
    private List<PollResponse> polls;
}
