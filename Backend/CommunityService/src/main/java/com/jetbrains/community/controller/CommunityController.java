package com.jetbrains.community.controller;

import com.jetbrains.community.dto.*;
import com.jetbrains.community.entity.ClubWeekendRsvp;
import com.jetbrains.community.service.CommunityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/community")
@RequiredArgsConstructor
public class CommunityController {

    private final CommunityService communityService;

    @GetMapping("/hub")
    public ResponseEntity<CommunityHubResponse> getHub(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getHub(city, userId));
    }

    @GetMapping("/clubs/{slugOrId}/workspace")
    public ResponseEntity<ClubWorkspaceResponse> getClubWorkspace(
            @PathVariable String slugOrId,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getClubWorkspace(slugOrId, userId));
    }

    @GetMapping("/clubs")
    public ResponseEntity<List<ClubResponse>> getClubs(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getClubs(city, search, userId));
    }

    @GetMapping("/clubs/slug/{slugOrId}")
    public ResponseEntity<ClubResponse> getClubBySlug(
            @PathVariable String slugOrId,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getClubBySlugOrId(slugOrId, userId));
    }

    @GetMapping("/clubs/membership-check")
    public ResponseEntity<MembershipCheckResponse> checkMembership(
            @RequestParam String experienceRef,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.checkMembershipByExperience(experienceRef, userId));
    }

    @PostMapping("/clubs")
    public ResponseEntity<ClubResponse> createClub(
            @Valid @RequestBody CreateClubRequest request,
            @RequestParam(required = false) UUID creatorId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createClub(request, creatorId));
    }

    @PostMapping("/clubs/{clubId}/join")
    public ResponseEntity<ClubResponse> joinClub(
            @PathVariable UUID clubId,
            @Valid @RequestBody JoinClubRequest request) {
        return ResponseEntity.ok(communityService.joinClub(clubId, request));
    }

    @DeleteMapping("/clubs/{clubId}/leave")
    public ResponseEntity<ClubResponse> leaveClub(
            @PathVariable UUID clubId,
            @RequestParam UUID userId) {
        return ResponseEntity.ok(communityService.leaveClub(clubId, userId));
    }

    @PostMapping("/clubs/{clubId}/toggle-follow")
    public ResponseEntity<ClubResponse> toggleFollow(
            @PathVariable UUID clubId,
            @RequestParam UUID userId,
            @RequestParam(required = false) String userName) {
        return ResponseEntity.ok(communityService.toggleFollow(clubId, userId, userName));
    }

    @PatchMapping("/clubs/{clubId}/host-note")
    public ResponseEntity<ClubResponse> updateHostNote(
            @PathVariable UUID clubId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(communityService.updateHostNote(clubId, body.get("hostNote")));
    }

    @GetMapping("/clubs/{clubId}/members")
    public ResponseEntity<List<ClubMemberResponse>> getMembers(
            @PathVariable UUID clubId,
            @RequestParam(required = false, defaultValue = "APPROVED") String status) {
        return ResponseEntity.ok(communityService.getClubMembers(clubId, status));
    }

    @GetMapping("/requests/pending")
    public ResponseEntity<List<ClubMemberResponse>> getPendingJoinRequests() {
        return ResponseEntity.ok(communityService.getPendingJoinRequests());
    }

    @PatchMapping("/memberships/{membershipId}/decision")
    public ResponseEntity<ClubMemberResponse> decideMembership(
            @PathVariable UUID membershipId,
            @Valid @RequestBody MembershipDecisionRequest request) {
        return ResponseEntity.ok(communityService.decideMembership(membershipId, request));
    }

    @GetMapping("/clubs/{clubId}/posts")
    public ResponseEntity<List<PostResponse>> getClubPosts(
            @PathVariable UUID clubId,
            @RequestParam(required = false) String tag,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getClubPosts(clubId, tag, userId));
    }

    @PostMapping("/clubs/{clubId}/posts")
    public ResponseEntity<PostResponse> createPost(
            @PathVariable UUID clubId,
            @Valid @RequestBody CreatePostRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createPost(clubId, request));
    }

    @DeleteMapping("/posts/{postId}")
    public ResponseEntity<Void> deletePost(
            @PathVariable UUID postId,
            @RequestParam(required = false) UUID userId) {
        communityService.deletePost(postId, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/posts/{postId}/toggle-like")
    public ResponseEntity<PostResponse> toggleLike(
            @PathVariable UUID postId,
            @RequestParam UUID userId) {
        return ResponseEntity.ok(communityService.togglePostLike(postId, userId));
    }

    @PostMapping("/posts/{postId}/replies")
    public ResponseEntity<PostResponse.ReplyResponse> addReply(
            @PathVariable UUID postId,
            @Valid @RequestBody CreateReplyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.addReply(postId, request));
    }

    @GetMapping("/clubs/{clubId}/rsvps")
    public ResponseEntity<List<ClubWeekendRsvp>> getWeekendRsvps(
            @PathVariable UUID clubId,
            @RequestParam UUID userId) {
        return ResponseEntity.ok(communityService.getWeekendRsvps(clubId, userId));
    }

    @PostMapping("/clubs/{clubId}/rsvp")
    public ResponseEntity<List<ClubWeekendRsvp>> toggleWeekendRsvp(
            @PathVariable UUID clubId,
            @Valid @RequestBody RsvpRequest request) {
        return ResponseEntity.ok(communityService.toggleWeekendRsvp(clubId, request));
    }

    @GetMapping("/polls")
    public ResponseEntity<List<PollResponse>> getPolls(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) UUID clubId,
            @RequestParam(required = false) UUID userId) {
        return ResponseEntity.ok(communityService.getPolls(city, clubId, userId));
    }

    @PostMapping("/polls")
    public ResponseEntity<PollResponse> createPoll(@Valid @RequestBody CreatePollRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(communityService.createPoll(request));
    }

    @PostMapping("/polls/{pollId}/vote")
    public ResponseEntity<PollResponse> voteOnPoll(
            @PathVariable UUID pollId,
            @Valid @RequestBody VoteRequest request) {
        return ResponseEntity.ok(communityService.voteOnPoll(pollId, request));
    }

    @DeleteMapping("/polls/{pollId}")
    public ResponseEntity<Void> deletePoll(@PathVariable UUID pollId) {
        communityService.deletePoll(pollId);
        return ResponseEntity.noContent().build();
    }
}
