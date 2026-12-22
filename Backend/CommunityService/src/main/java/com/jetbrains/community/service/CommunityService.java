package com.jetbrains.community.service;

import com.jetbrains.community.dto.*;
import com.jetbrains.community.entity.*;
import com.jetbrains.community.exception.ForbiddenException;
import com.jetbrains.community.exception.ResourceNotFoundException;
import com.jetbrains.community.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class CommunityService {

    private static final String STATUS_APPROVED = "APPROVED";
    private static final String STATUS_PENDING = "PENDING";
    private static final String STATUS_REJECTED = "REJECTED";
    private static final String STATUS_NOT_JOINED = "NOT_JOINED";
    private static final String POLICY_OPEN = "OPEN";

    private final CommunityClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;
    private final ClubPostRepository postRepository;
    private final ClubPostLikeRepository postLikeRepository;
    private final ClubPostReplyRepository postReplyRepository;
    private final ClubWeekendRsvpRepository rsvpRepository;
    private final CommunityPollRepository pollRepository;
    private final CommunityPollOptionRepository pollOptionRepository;
    private final CommunityPollVoteRepository pollVoteRepository;

    private Map<UUID, Long> toCountMap(List<Object[]> rows) {
        Map<UUID, Long> map = new HashMap<>();
        for (Object[] row : rows) {
            if (row[0] != null && row[1] != null) {
                map.put((UUID) row[0], ((Number) row[1]).longValue());
            }
        }
        return map;
    }

    private CommunityClub findClubBySlugOrId(String slugOrId) {
        if (slugOrId == null || slugOrId.isBlank()) {
            throw new ResourceNotFoundException("Club not found: " + slugOrId);
        }
        try {
            UUID id = UUID.fromString(slugOrId.trim());
            return clubRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + slugOrId));
        } catch (IllegalArgumentException ignored) {
            return clubRepository.findBySlugIgnoreCase(slugOrId.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + slugOrId));
        }
    }

    private void ensureClubMember(UUID clubId, UUID userId) {
        if (userId == null || !membershipRepository.existsByClubIdAndUserIdAndStatus(clubId, userId, STATUS_APPROVED)) {
            throw new ForbiddenException(
                    "Join this club first to access member posts, carpools, and weekend check-ins."
            );
        }
    }

    private String normalizeJoinPolicy(String policy) {
        // Open instant join across all clubs — no organizer approval required
        return POLICY_OPEN;
    }

    private String buildInitials(String name) {
        if (name == null || name.isBlank()) return "W";
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        return ("" + parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }

    @Transactional(readOnly = true)
    public CommunityHubResponse getHub(String city, UUID userId) {
        boolean filterByCity = city != null && !city.isBlank() && !"All".equalsIgnoreCase(city);
        String cityTrimmed = filterByCity ? city.trim() : "";

        CompletableFuture<List<CommunityClub>> clubsFuture = CompletableFuture.supplyAsync(
                () -> filterByCity ? clubRepository.findByCityIgnoreCase(cityTrimmed) : clubRepository.findAll());
        CompletableFuture<List<ClubMembership>> userMembershipsFuture = userId != null
                ? CompletableFuture.supplyAsync(() -> membershipRepository.findByUserId(userId))
                : CompletableFuture.completedFuture(Collections.emptyList());
        CompletableFuture<Map<UUID, Long>> pendingCountsFuture = CompletableFuture.supplyAsync(
                () -> toCountMap(membershipRepository.countPendingGroupedByClub()));
        CompletableFuture<Map<UUID, Long>> postCountsFuture = CompletableFuture.supplyAsync(
                () -> toCountMap(postRepository.countPostsGroupedByClub()));
        CompletableFuture<List<ClubWeekendRsvp>> rsvpsFuture = CompletableFuture.supplyAsync(rsvpRepository::findAll);
        CompletableFuture<List<CommunityPoll>> pollsFuture = CompletableFuture.supplyAsync(
                () -> filterByCity
                        ? pollRepository.findByClubIdIsNullAndCityIgnoreCaseAndIsActiveTrueOrderByCreatedAtDesc(cityTrimmed)
                        : pollRepository.findByClubIdIsNullAndIsActiveTrueOrderByCreatedAtDesc());

        List<CommunityClub> clubs = clubsFuture.join();
        List<CommunityPoll> polls = pollsFuture.join();

        List<UUID> clubIds = clubs.stream().map(CommunityClub::getClubId).toList();
        List<UUID> pollIds = polls.stream().map(CommunityPoll::getPollId).toList();

        CompletableFuture<List<ClubPost>> recentPostsFuture = clubIds.isEmpty()
                ? CompletableFuture.completedFuture(Collections.emptyList())
                : CompletableFuture.supplyAsync(() -> postRepository.findByClubIdInOrderByCreatedAtDesc(clubIds, PageRequest.of(0, 6)));
        CompletableFuture<List<CommunityPollOption>> optionsFuture = pollIds.isEmpty()
                ? CompletableFuture.completedFuture(Collections.emptyList())
                : CompletableFuture.supplyAsync(() -> pollOptionRepository.findByPollIdIn(pollIds));
        CompletableFuture<List<CommunityPollVote>> votesFuture = (userId == null || pollIds.isEmpty())
                ? CompletableFuture.completedFuture(Collections.emptyList())
                : CompletableFuture.supplyAsync(() -> pollVoteRepository.findByUserIdAndPollIdIn(userId, pollIds));

        Map<UUID, String> userStatusByClub = new HashMap<>();
        for (ClubMembership m : userMembershipsFuture.join()) {
            String st = m.getStatus() != null ? m.getStatus().toUpperCase() : STATUS_APPROVED;
            userStatusByClub.put(m.getClubId(), st);
        }

        Map<UUID, Long> pendingByClub = pendingCountsFuture.join();
        Map<UUID, Long> postsCountByClub = postCountsFuture.join();
        Map<UUID, List<ClubWeekendRsvp>> rsvpsByClub = rsvpsFuture.join().stream()
                .collect(Collectors.groupingBy(ClubWeekendRsvp::getClubId));

        Map<UUID, CommunityClub> clubById = new HashMap<>();
        for (CommunityClub c : clubs) {
            clubById.put(c.getClubId(), c);
        }

        List<ClubResponse> clubResponses = clubs.stream()
                .sorted(Comparator.comparing(CommunityClub::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(c -> {
                    List<ClubWeekendRsvp> clubRsvps = rsvpsByClub.getOrDefault(c.getClubId(), Collections.emptyList());
                    String status = userStatusByClub.getOrDefault(c.getClubId(), STATUS_NOT_JOINED);
                    return toClubResponseFast(
                            c,
                            status,
                            postsCountByClub.getOrDefault(c.getClubId(), 0L),
                            (long) clubRsvps.size(),
                            pendingByClub.getOrDefault(c.getClubId(), 0L),
                            clubRsvps
                    );
                })
                .collect(Collectors.toList());

        Map<UUID, List<CommunityPollOption>> optionsByPoll = optionsFuture.join().stream()
                .collect(Collectors.groupingBy(CommunityPollOption::getPollId));

        Map<UUID, UUID> userVotesByPoll = new HashMap<>();
        for (CommunityPollVote v : votesFuture.join()) {
            userVotesByPoll.put(v.getPollId(), v.getOptionId());
        }

        List<PollResponse> pollResponses = polls.stream()
                .map(p -> toPollResponseFast(p, optionsByPoll.getOrDefault(p.getPollId(), Collections.emptyList()), userVotesByPoll.get(p.getPollId())))
                .collect(Collectors.toList());

        // Recent Pulse Activity Strip (latest posts across Pune & Mumbai clubs)
        List<CommunityHubResponse.ActivityItem> recentActivity = recentPostsFuture.join().stream()
                .filter(p -> clubById.containsKey(p.getClubId()))
                .map(p -> {
                    CommunityClub c = clubById.get(p.getClubId());
                    return CommunityHubResponse.ActivityItem.builder()
                            .postId(p.getPostId())
                            .clubId(p.getClubId())
                            .clubSlug(c.getSlug())
                            .clubName(c.getName())
                            .city(c.getCity())
                            .authorName(p.getAuthorName())
                            .tag(p.getTag())
                            .content(p.getContent())
                            .createdAt(p.getCreatedAt())
                            .build();
                })
                .collect(Collectors.toList());

        // Accurately attributed Field Notes (slug guaranteed to match real club!)
        Map<String, CommunityClub> clubBySlug = new HashMap<>();
        clubs.forEach(c -> clubBySlug.put(c.getSlug(), c));

        List<CommunityHubResponse.FieldNoteItem> fieldNotes = new ArrayList<>();
        addFieldNoteIfExists(fieldNotes, clubBySlug, "fn-tabletop", "club-tabletop", "SAT 15 NOV · PUNE",
                "/media/exp-boardgames.jpg", "11 solo joiners turned into a 3-hour Catan rematch at Lane 6", 13);
        addFieldNoteIfExists(fieldNotes, clubBySlug, "fn-bouldering", "club-bouldering", "SUN 16 NOV · PUNE",
                "/media/exp-trek.jpg", "First-light ridge climbs followed by hand-ground Araku pour-overs", 10);
        addFieldNoteIfExists(fieldNotes, clubBySlug, "fn-pottery", "club-clay-coffee", "SUN 16 NOV · AUNDH",
                "/media/exp-pottery.jpg", "Zero-experience wheel throwing, warm masala chai, and 8 new studio friends", 8);

        return CommunityHubResponse.builder()
                .clubs(clubResponses)
                .polls(pollResponses)
                .recentActivity(recentActivity)
                .fieldNotes(fieldNotes)
                .build();
    }

    private void addFieldNoteIfExists(
            List<CommunityHubResponse.FieldNoteItem> out,
            Map<String, CommunityClub> bySlug,
            String id,
            String slug,
            String dateLabel,
            String image,
            String moment,
            int attendeeCount
    ) {
        CommunityClub club = bySlug.get(slug);
        if (club == null) return;
        out.add(CommunityHubResponse.FieldNoteItem.builder()
                .id(id)
                .clubSlug(club.getSlug())
                .clubName(club.getName())
                .city(club.getCity())
                .dateLabel(dateLabel)
                .image(image)
                .moment(moment)
                .attendeeCount(attendeeCount)
                .build());
    }

    @Transactional(readOnly = true)
    public ClubWorkspaceResponse getClubWorkspace(String slugOrId, UUID userId) {
        CommunityClub club = findClubBySlugOrId(slugOrId);
        UUID clubId = club.getClubId();

        CompletableFuture<List<ClubMembership>> membershipsFuture = CompletableFuture.supplyAsync(
                () -> membershipRepository.findByClubId(clubId));
        CompletableFuture<List<ClubWeekendRsvp>> rsvpsFuture = CompletableFuture.supplyAsync(
                () -> rsvpRepository.findByClubIdOrderByCreatedAtDesc(clubId));
        CompletableFuture<List<ClubPost>> postsFuture = CompletableFuture.supplyAsync(
                () -> postRepository.findByClubIdOrderByIsPinnedDescCreatedAtDesc(clubId));

        List<ClubMembership> clubMemberships = membershipsFuture.join();
        List<ClubWeekendRsvp> clubRsvps = rsvpsFuture.join();
        List<ClubPost> clubPostsRaw = postsFuture.join();

        String status = STATUS_NOT_JOINED;
        long pendingCount = 0;
        List<ClubMemberResponse> approvedMembers = new ArrayList<>();

        for (ClubMembership m : clubMemberships) {
            String st = m.getStatus() != null ? m.getStatus().toUpperCase() : STATUS_APPROVED;
            if (userId != null && userId.equals(m.getUserId())) {
                status = st;
            }
            if (STATUS_PENDING.equals(st)) pendingCount++;
            if (STATUS_APPROVED.equals(st)) {
                approvedMembers.add(toClubMemberResponse(m, club));
            }
        }

        ClubResponse clubResp = toClubResponseFast(
                club, status, (long) clubPostsRaw.size(), (long) clubRsvps.size(), pendingCount, clubRsvps
        );

        boolean isApproved = STATUS_APPROVED.equalsIgnoreCase(status);
        List<PostResponse> postResponses = Collections.emptyList();
        List<ClubWeekendRsvp> exposedRsvps = Collections.emptyList();
        List<PollResponse> clubPollResponses = Collections.emptyList();

        if (isApproved) {
            List<UUID> postIds = clubPostsRaw.stream().map(ClubPost::getPostId).toList();

            CompletableFuture<List<ClubPostReply>> repliesFuture = postIds.isEmpty()
                    ? CompletableFuture.completedFuture(Collections.emptyList())
                    : CompletableFuture.supplyAsync(() -> postReplyRepository.findByPostIdInOrderByCreatedAtAsc(postIds));
            CompletableFuture<List<ClubPostLike>> likesFuture = (userId == null || postIds.isEmpty())
                    ? CompletableFuture.completedFuture(Collections.emptyList())
                    : CompletableFuture.supplyAsync(() -> postLikeRepository.findByUserIdAndPostIdIn(userId, postIds));
            CompletableFuture<List<CommunityPoll>> clubPollsFuture = CompletableFuture.supplyAsync(
                    () -> pollRepository.findByClubIdAndIsActiveTrueOrderByCreatedAtDesc(clubId));

            List<CommunityPoll> clubPolls = clubPollsFuture.join();
            List<UUID> pollIds = clubPolls.stream().map(CommunityPoll::getPollId).toList();

            CompletableFuture<List<CommunityPollOption>> optionsFuture = pollIds.isEmpty()
                    ? CompletableFuture.completedFuture(Collections.emptyList())
                    : CompletableFuture.supplyAsync(() -> pollOptionRepository.findByPollIdIn(pollIds));
            CompletableFuture<List<CommunityPollVote>> votesFuture = (userId == null || pollIds.isEmpty())
                    ? CompletableFuture.completedFuture(Collections.emptyList())
                    : CompletableFuture.supplyAsync(() -> pollVoteRepository.findByUserIdAndPollIdIn(userId, pollIds));

            Set<UUID> likedIds = likesFuture.join().stream()
                    .map(ClubPostLike::getPostId)
                    .collect(Collectors.toSet());
            Map<UUID, List<ClubPostReply>> repliesByPost = repliesFuture.join().stream()
                    .collect(Collectors.groupingBy(ClubPostReply::getPostId));

            postResponses = clubPostsRaw.stream()
                    .map(p -> toPostResponseFast(p, repliesByPost.getOrDefault(p.getPostId(), Collections.emptyList()), likedIds.contains(p.getPostId())))
                    .collect(Collectors.toList());

            exposedRsvps = clubRsvps;

            Map<UUID, List<CommunityPollOption>> optionsByPoll = optionsFuture.join().stream()
                    .collect(Collectors.groupingBy(CommunityPollOption::getPollId));
            Map<UUID, UUID> userVotesByPoll = new HashMap<>();
            for (CommunityPollVote v : votesFuture.join()) {
                userVotesByPoll.put(v.getPollId(), v.getOptionId());
            }
            clubPollResponses = clubPolls.stream()
                    .map(p -> toPollResponseFast(p, optionsByPoll.getOrDefault(p.getPollId(), Collections.emptyList()), userVotesByPoll.get(p.getPollId())))
                    .collect(Collectors.toList());
        }

        return ClubWorkspaceResponse.builder()
                .club(clubResp)
                .members(approvedMembers)
                .posts(postResponses)
                .rsvps(exposedRsvps)
                .polls(clubPollResponses)
                .build();
    }

    @Transactional(readOnly = true)
    public List<ClubResponse> getClubs(String city, String search, UUID userId) {
        List<ClubResponse> all = getHub(city, userId).getClubs();
        String q = (search != null) ? search.trim().toLowerCase() : "";
        if (q.isEmpty()) return all;
        return all.stream()
                .filter(c -> c.getName().toLowerCase().contains(q)
                        || c.getNeighborhood().toLowerCase().contains(q)
                        || c.getHostName().toLowerCase().contains(q)
                        || (c.getClubTag() != null && c.getClubTag().toLowerCase().contains(q)))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ClubResponse getClubBySlugOrId(String slugOrId, UUID userId) {
        return getClubWorkspace(slugOrId, userId).getClub();
    }

    public ClubResponse createClub(CreateClubRequest req, UUID creatorId) {
        String slugBase = req.getName().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        String slug = slugBase + "-" + UUID.randomUUID().toString().substring(0, 6);
        String policy = normalizeJoinPolicy(req.getJoinPolicy());

        CommunityClub club = CommunityClub.builder()
                .slug(slug)
                .experienceRef(req.getExperienceRef())
                .name(req.getName().trim())
                .hostName(req.getHostName().trim())
                .cadence(req.getCadence().trim())
                .city(req.getCity().trim())
                .neighborhood(req.getNeighborhood().trim())
                .clubTag(req.getClubTag() != null && !req.getClubTag().isBlank() ? req.getClubTag().trim() : "New Local Circle")
                .description(req.getDescription().trim())
                .hostNote(req.getHostNote() != null && !req.getHostNote().isBlank()
                        ? req.getHostNote().trim()
                        : "Welcome to our new weekend circle! Drop a note below if you're pulling up solo or looking to carpool.")
                .imageUrl(req.getImageUrl() != null && !req.getImageUrl().isBlank()
                        ? req.getImageUrl().trim()
                        : "/media/host-community.jpg")
                .joinPolicy(policy)
                .memberCount(1)
                .build();

        CommunityClub saved = clubRepository.save(club);

        if (creatorId != null) {
            membershipRepository.save(ClubMembership.builder()
                    .clubId(saved.getClubId())
                    .userId(creatorId)
                    .userName(req.getHostName().trim())
                    .role("HOST")
                    .status(STATUS_APPROVED)
                    .neighborhood(req.getNeighborhood().trim())
                    .sessionsAttended(1)
                    .comingSolo(true)
                    .build());
        }

        return toClubResponseFast(saved, creatorId != null ? STATUS_APPROVED : STATUS_NOT_JOINED, 0L, 0L, 0L, Collections.emptyList());
    }

    public ClubResponse joinClub(UUID clubId, JoinClubRequest req) {
        CommunityClub club = clubRepository.findById(clubId)
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + clubId));

        // Open instant join: every user joins as APPROVED with no organizer approval step
        String targetStatus = STATUS_APPROVED;
        String safeUserName = (req.getUserName() != null && !req.getUserName().isBlank())
                ? req.getUserName().trim()
                : "Weekend Member";

        Optional<ClubMembership> existingOpt = membershipRepository.findByClubIdAndUserId(clubId, req.getUserId());
        if (existingOpt.isPresent()) {
            ClubMembership existing = existingOpt.get();
            if (STATUS_APPROVED.equalsIgnoreCase(existing.getStatus())) {
                return getClubBySlugOrId(clubId.toString(), req.getUserId());
            }
            existing.setUserName(safeUserName);
            existing.setNeighborhood(req.getNeighborhood());
            existing.setExperienceLevel(req.getExperienceLevel());
            existing.setComingSolo(req.getComingSolo() == null || req.getComingSolo());
            existing.setJoinNote(req.getJoinNote());
            existing.setStatus(targetStatus);
            membershipRepository.save(existing);

            club.setMemberCount(club.getMemberCount() + 1);
            clubRepository.save(club);
            return getClubBySlugOrId(clubId.toString(), req.getUserId());
        }

        membershipRepository.save(ClubMembership.builder()
                .clubId(clubId)
                .userId(req.getUserId())
                .userName(safeUserName)
                .role("MEMBER")
                .status(targetStatus)
                .neighborhood(req.getNeighborhood() != null && !req.getNeighborhood().isBlank()
                        ? req.getNeighborhood().trim()
                        : club.getCity())
                .sessionsAttended(0)
                .experienceLevel(req.getExperienceLevel() != null && !req.getExperienceLevel().isBlank()
                        ? req.getExperienceLevel().trim()
                        : "First-Timer")
                .comingSolo(req.getComingSolo() == null || req.getComingSolo())
                .joinNote(req.getJoinNote() != null ? req.getJoinNote().trim() : null)
                .build());

        club.setMemberCount(club.getMemberCount() + 1);
        clubRepository.save(club);

        return getClubBySlugOrId(clubId.toString(), req.getUserId());
    }

    public ClubResponse leaveClub(UUID clubId, UUID userId) {
        CommunityClub club = clubRepository.findById(clubId)
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + clubId));

        Optional<ClubMembership> existingOpt = membershipRepository.findByClubIdAndUserId(clubId, userId);
        if (existingOpt.isPresent()) {
            ClubMembership existing = existingOpt.get();
            boolean wasApproved = STATUS_APPROVED.equalsIgnoreCase(existing.getStatus());
            membershipRepository.delete(existing);
            if (wasApproved) {
                club.setMemberCount(Math.max(0, club.getMemberCount() - 1));
                clubRepository.save(club);
            }
        }
        return getClubBySlugOrId(clubId.toString(), userId);
    }

    public ClubResponse toggleFollow(UUID clubId, UUID userId, String userName) {
        Optional<ClubMembership> existing = membershipRepository.findByClubIdAndUserId(clubId, userId);
        if (existing.isPresent() && STATUS_APPROVED.equalsIgnoreCase(existing.get().getStatus())) {
            return leaveClub(clubId, userId);
        }
        JoinClubRequest req = new JoinClubRequest();
        req.setUserId(userId);
        req.setUserName(userName);
        return joinClub(clubId, req);
    }

    public ClubResponse updateHostNote(UUID clubId, String hostNote) {
        CommunityClub club = clubRepository.findById(clubId)
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + clubId));
        if (hostNote == null || hostNote.isBlank()) {
            throw new IllegalArgumentException("Host note cannot be empty");
        }
        club.setHostNote(hostNote.trim());
        clubRepository.save(club);
        return getClubBySlugOrId(clubId.toString(), null);
    }

    @Transactional(readOnly = true)
    public List<ClubMemberResponse> getClubMembers(UUID clubId, String status) {
        CommunityClub club = clubRepository.findById(clubId)
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + clubId));

        String targetStatus = (status != null && !status.isBlank())
                ? status.trim().toUpperCase()
                : STATUS_APPROVED;

        List<ClubMembership> memberships = "ALL".equalsIgnoreCase(targetStatus)
                ? membershipRepository.findByClubId(clubId)
                : membershipRepository.findByClubIdAndStatusOrderByJoinedAtAsc(clubId, targetStatus);

        return memberships.stream()
                .map(m -> toClubMemberResponse(m, club))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ClubMemberResponse> getPendingJoinRequests() {
        List<ClubMembership> pending = membershipRepository.findByStatusOrderByJoinedAtDesc(STATUS_PENDING);
        if (pending.isEmpty()) return Collections.emptyList();

        Set<UUID> clubIds = pending.stream().map(ClubMembership::getClubId).collect(Collectors.toSet());
        Map<UUID, CommunityClub> clubMap = new HashMap<>();
        clubRepository.findAllById(clubIds).forEach(c -> clubMap.put(c.getClubId(), c));

        return pending.stream()
                .map(m -> toClubMemberResponse(m, clubMap.get(m.getClubId())))
                .collect(Collectors.toList());
    }

    public ClubMemberResponse decideMembership(UUID membershipId, MembershipDecisionRequest req) {
        String role = req.getHostRole() != null ? req.getHostRole().trim().toUpperCase() : "";
        if (!"HOST".equals(role) && !"ORGANIZER".equals(role)) {
            throw new ForbiddenException("Only verified Organizers/Hosts can approve or reject join requests.");
        }

        String decision = req.getStatus() != null ? req.getStatus().trim().toUpperCase() : "";
        if (!STATUS_APPROVED.equals(decision) && !STATUS_REJECTED.equals(decision)) {
            throw new IllegalArgumentException("Decision must be APPROVED or REJECTED.");
        }

        ClubMembership membership = membershipRepository.findById(membershipId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership request not found: " + membershipId));

        CommunityClub club = clubRepository.findById(membership.getClubId())
                .orElseThrow(() -> new ResourceNotFoundException("Club not found: " + membership.getClubId()));

        String previousStatus = membership.getStatus() != null ? membership.getStatus() : STATUS_PENDING;
        membership.setStatus(decision);
        ClubMembership saved = membershipRepository.save(membership);

        if (!STATUS_APPROVED.equalsIgnoreCase(previousStatus) && STATUS_APPROVED.equals(decision)) {
            club.setMemberCount(club.getMemberCount() + 1);
            clubRepository.save(club);
        } else if (STATUS_APPROVED.equalsIgnoreCase(previousStatus) && STATUS_REJECTED.equals(decision)) {
            club.setMemberCount(Math.max(0, club.getMemberCount() - 1));
            clubRepository.save(club);
        }

        return toClubMemberResponse(saved, club);
    }

    @Transactional(readOnly = true)
    public MembershipCheckResponse checkMembershipByExperience(String experienceRef, UUID userId) {
        if (experienceRef == null || experienceRef.isBlank()) {
            return MembershipCheckResponse.builder().clubFound(false).isMember(false).status(STATUS_NOT_JOINED).build();
        }
        Optional<CommunityClub> matchedClubOpt = clubRepository.findByExperienceRefIgnoreCase(experienceRef.trim());

        if (matchedClubOpt.isEmpty()) {
            return MembershipCheckResponse.builder().clubFound(false).isMember(false).status(STATUS_NOT_JOINED).build();
        }

        CommunityClub club = matchedClubOpt.get();
        String status = (userId != null)
                ? membershipRepository.findByClubIdAndUserId(club.getClubId(), userId)
                        .map(m -> m.getStatus() != null ? m.getStatus() : STATUS_APPROVED)
                        .orElse(STATUS_NOT_JOINED)
                : STATUS_NOT_JOINED;

        return MembershipCheckResponse.builder()
                .clubFound(true)
                .isMember(STATUS_APPROVED.equalsIgnoreCase(status))
                .clubId(club.getClubId())
                .clubName(club.getName())
                .slug(club.getSlug())
                .joinPolicy(normalizeJoinPolicy(club.getJoinPolicy()))
                .status(status)
                .build();
    }

    @Transactional(readOnly = true)
    public List<PostResponse> getClubPosts(UUID clubId, String tag, UUID userId) {
        ensureClubMember(clubId, userId);

        boolean filterByTag = tag != null && !tag.isBlank() && !"All".equalsIgnoreCase(tag);
        List<ClubPost> posts = filterByTag
                ? postRepository.findByClubIdAndTagIgnoreCaseOrderByIsPinnedDescCreatedAtDesc(clubId, tag.trim())
                : postRepository.findByClubIdOrderByIsPinnedDescCreatedAtDesc(clubId);

        if (posts.isEmpty()) return Collections.emptyList();

        List<UUID> postIds = posts.stream().map(ClubPost::getPostId).toList();
        CompletableFuture<List<ClubPostReply>> repliesFuture = CompletableFuture.supplyAsync(
                () -> postReplyRepository.findByPostIdInOrderByCreatedAtAsc(postIds));
        CompletableFuture<List<ClubPostLike>> likesFuture = userId != null
                ? CompletableFuture.supplyAsync(() -> postLikeRepository.findByUserIdAndPostIdIn(userId, postIds))
                : CompletableFuture.completedFuture(Collections.emptyList());

        Set<UUID> likedIds = likesFuture.join().stream()
                .map(ClubPostLike::getPostId)
                .collect(Collectors.toSet());
        Map<UUID, List<ClubPostReply>> repliesByPost = repliesFuture.join().stream()
                .collect(Collectors.groupingBy(ClubPostReply::getPostId));

        return posts.stream()
                .map(p -> toPostResponseFast(p, repliesByPost.getOrDefault(p.getPostId(), Collections.emptyList()), likedIds.contains(p.getPostId())))
                .collect(Collectors.toList());
    }

    public PostResponse createPost(UUID clubId, CreatePostRequest req) {
        if (!clubRepository.existsById(clubId)) {
            throw new ResourceNotFoundException("Club not found: " + clubId);
        }
        ensureClubMember(clubId, req.getAuthorId());

        ClubPost saved = postRepository.save(ClubPost.builder()
                .clubId(clubId)
                .authorId(req.getAuthorId())
                .authorName(req.getAuthorName().trim())
                .tag(req.getTag().trim())
                .content(req.getContent().trim())
                .likesCount(0)
                .isPinned(false)
                .build());
        return toPostResponseFast(saved, Collections.emptyList(), false);
    }

    public void deletePost(UUID postId, UUID userId) {
        ClubPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found: " + postId));
        if (userId != null && !post.getAuthorId().equals(userId)) {
            throw new IllegalArgumentException("You can only delete your own post");
        }
        postRepository.delete(post);
    }

    public PostResponse togglePostLike(UUID postId, UUID userId) {
        ClubPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found: " + postId));
        ensureClubMember(post.getClubId(), userId);

        Optional<ClubPostLike> existing = postLikeRepository.findByPostIdAndUserId(postId, userId);
        boolean nowLiked;
        if (existing.isPresent()) {
            postLikeRepository.delete(existing.get());
            post.setLikesCount(Math.max(0, post.getLikesCount() - 1));
            nowLiked = false;
        } else {
            postLikeRepository.save(ClubPostLike.builder().postId(postId).userId(userId).build());
            post.setLikesCount(post.getLikesCount() + 1);
            nowLiked = true;
        }
        ClubPost saved = postRepository.save(post);
        List<ClubPostReply> replies = postReplyRepository.findByPostIdOrderByCreatedAtAsc(postId);
        return toPostResponseFast(saved, replies, nowLiked);
    }

    public PostResponse.ReplyResponse addReply(UUID postId, CreateReplyRequest req) {
        ClubPost post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("Post not found: " + postId));
        ensureClubMember(post.getClubId(), req.getAuthorId());

        ClubPostReply saved = postReplyRepository.save(ClubPostReply.builder()
                .postId(postId)
                .authorId(req.getAuthorId())
                .authorName(req.getAuthorName().trim())
                .content(req.getContent().trim())
                .build());
        return PostResponse.ReplyResponse.builder()
                .replyId(saved.getReplyId())
                .postId(saved.getPostId())
                .authorId(saved.getAuthorId())
                .authorName(saved.getAuthorName())
                .content(saved.getContent())
                .createdAt(saved.getCreatedAt())
                .build();
    }

    @Transactional(readOnly = true)
    public List<ClubWeekendRsvp> getWeekendRsvps(UUID clubId, UUID userId) {
        ensureClubMember(clubId, userId);
        return rsvpRepository.findByClubIdOrderByCreatedAtDesc(clubId);
    }

    public List<ClubWeekendRsvp> toggleWeekendRsvp(UUID clubId, RsvpRequest req) {
        if (!clubRepository.existsById(clubId)) {
            throw new ResourceNotFoundException("Club not found: " + clubId);
        }
        ensureClubMember(clubId, req.getUserId());

        Optional<ClubWeekendRsvp> existing = rsvpRepository.findByClubIdAndUserId(clubId, req.getUserId());
        if (existing.isPresent()) {
            rsvpRepository.delete(existing.get());
        } else {
            rsvpRepository.save(ClubWeekendRsvp.builder()
                    .clubId(clubId)
                    .userId(req.getUserId())
                    .userName(req.getUserName().trim())
                    .neighborhood(req.getNeighborhood() != null && !req.getNeighborhood().isBlank()
                            ? req.getNeighborhood().trim()
                            : "Pune")
                    .goingSolo(req.getGoingSolo() == null || req.getGoingSolo())
                    .build());
        }
        return rsvpRepository.findByClubIdOrderByCreatedAtDesc(clubId);
    }

    @Transactional(readOnly = true)
    public List<PollResponse> getPolls(String city, UUID clubId, UUID userId) {
        boolean filterCity = city != null && !city.isBlank() && !"All".equalsIgnoreCase(city);

        CompletableFuture<List<CommunityPoll>> pollsFuture = CompletableFuture.supplyAsync(() -> {
            if (clubId != null) {
                return pollRepository.findByClubIdAndIsActiveTrueOrderByCreatedAtDesc(clubId);
            }
            return filterCity
                    ? pollRepository.findByCityIgnoreCaseAndIsActiveTrueOrderByCreatedAtDesc(city.trim())
                    : pollRepository.findByIsActiveTrueOrderByCreatedAtDesc();
        });
        CompletableFuture<List<ClubMembership>> membershipsFuture = (userId != null && clubId == null)
                ? CompletableFuture.supplyAsync(() -> membershipRepository.findByUserId(userId))
                : CompletableFuture.completedFuture(Collections.emptyList());

        List<CommunityPoll> polls = pollsFuture.join();
        if (filterCity && clubId != null) {
            polls = polls.stream()
                    .filter(p -> p.getCity().equalsIgnoreCase(city.trim()))
                    .toList();
        }
        if (clubId == null) {
            Map<UUID, String> statusByClub = new HashMap<>();
            membershipsFuture.join().forEach(m ->
                    statusByClub.put(m.getClubId(), m.getStatus() != null ? m.getStatus() : STATUS_APPROVED));
            polls = polls.stream()
                    .filter(p -> p.getClubId() == null || STATUS_APPROVED.equalsIgnoreCase(statusByClub.get(p.getClubId())))
                    .toList();
        }
        if (polls.isEmpty()) return Collections.emptyList();

        List<UUID> pollIds = polls.stream().map(CommunityPoll::getPollId).toList();
        CompletableFuture<List<CommunityPollOption>> optionsFuture = CompletableFuture.supplyAsync(
                () -> pollOptionRepository.findByPollIdIn(pollIds));
        CompletableFuture<List<CommunityPollVote>> votesFuture = userId != null
                ? CompletableFuture.supplyAsync(() -> pollVoteRepository.findByUserIdAndPollIdIn(userId, pollIds))
                : CompletableFuture.completedFuture(Collections.emptyList());

        Map<UUID, List<CommunityPollOption>> optionsByPoll = optionsFuture.join().stream()
                .collect(Collectors.groupingBy(CommunityPollOption::getPollId));
        Map<UUID, UUID> userVotesByPoll = new HashMap<>();
        for (CommunityPollVote v : votesFuture.join()) {
            userVotesByPoll.put(v.getPollId(), v.getOptionId());
        }

        return polls.stream()
                .map(p -> toPollResponseFast(p, optionsByPoll.getOrDefault(p.getPollId(), Collections.emptyList()), userVotesByPoll.get(p.getPollId())))
                .collect(Collectors.toList());
    }

    public PollResponse createPoll(CreatePollRequest req) {
        String role = req.getCreatorRole() != null ? req.getCreatorRole().trim().toUpperCase() : "";
        if (!"HOST".equals(role) && !"ORGANIZER".equals(role)) {
            throw new ForbiddenException("Only verified Organizers/Hosts can create weekend polls.");
        }

        List<String> cleanOptions = req.getOptions().stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .distinct()
                .toList();

        if (cleanOptions.size() < 2) {
            throw new IllegalArgumentException("Please provide at least 2 distinct poll options");
        }

        CommunityPoll poll = pollRepository.save(CommunityPoll.builder()
                .city(req.getCity().trim())
                .clubId(req.getClubId())
                .question(req.getQuestion().trim())
                .createdByUserId(req.getCreatedByUserId())
                .createdByName(req.getCreatedByName() != null && !req.getCreatedByName().isBlank()
                        ? req.getCreatedByName().trim()
                        : "Verified Host")
                .isActive(true)
                .build());

        List<CommunityPollOption> savedOpts = new ArrayList<>();
        for (String label : cleanOptions) {
            savedOpts.add(pollOptionRepository.save(CommunityPollOption.builder()
                    .pollId(poll.getPollId())
                    .label(label)
                    .votesCount(0)
                    .build()));
        }

        return toPollResponseFast(poll, savedOpts, null);
    }

    public PollResponse voteOnPoll(UUID pollId, VoteRequest req) {
        if (req.getUserId() == null) {
            throw new ForbiddenException("Please sign in to cast your vote.");
        }
        CommunityPoll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll not found: " + pollId));

        if (poll.getClubId() != null) {
            ensureClubMember(poll.getClubId(), req.getUserId());
        }

        CommunityPollOption targetOption = pollOptionRepository.findById(req.getOptionId())
                .orElseThrow(() -> new ResourceNotFoundException("Poll option not found: " + req.getOptionId()));

        if (!targetOption.getPollId().equals(pollId)) {
            throw new IllegalArgumentException("Option does not belong to this poll");
        }

        Optional<CommunityPollVote> existingVoteOpt = pollVoteRepository.findByPollIdAndUserId(pollId, req.getUserId());
        if (existingVoteOpt.isPresent()) {
            CommunityPollVote existingVote = existingVoteOpt.get();
            if (!existingVote.getOptionId().equals(req.getOptionId())) {
                pollOptionRepository.findById(existingVote.getOptionId()).ifPresent(prevOpt -> {
                    prevOpt.setVotesCount(Math.max(0, prevOpt.getVotesCount() - 1));
                    pollOptionRepository.save(prevOpt);
                });
                targetOption.setVotesCount(targetOption.getVotesCount() + 1);
                pollOptionRepository.save(targetOption);
                existingVote.setOptionId(req.getOptionId());
                pollVoteRepository.save(existingVote);
            }
        } else {
            targetOption.setVotesCount(targetOption.getVotesCount() + 1);
            pollOptionRepository.save(targetOption);
            pollVoteRepository.save(CommunityPollVote.builder()
                    .pollId(pollId)
                    .optionId(req.getOptionId())
                    .userId(req.getUserId())
                    .build());
        }

        return toPollResponseFast(poll, pollOptionRepository.findByPollId(pollId), req.getOptionId());
    }

    public void deletePoll(UUID pollId) {
        CommunityPoll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Poll not found: " + pollId));
        poll.setIsActive(false);
        pollRepository.save(poll);
    }

    private ClubResponse toClubResponseFast(
            CommunityClub club,
            String membershipStatus,
            Long postsCount,
            Long rsvpCount,
            Long pendingCount,
            List<ClubWeekendRsvp> clubRsvps
    ) {
        String normalizedStatus = (membershipStatus != null && !membershipStatus.isBlank())
                ? membershipStatus.toUpperCase()
                : STATUS_NOT_JOINED;

        List<String> initials = clubRsvps.stream()
                .map(r -> buildInitials(r.getUserName()))
                .limit(4)
                .collect(Collectors.toList());
        List<String> names = clubRsvps.stream()
                .map(ClubWeekendRsvp::getUserName)
                .limit(4)
                .collect(Collectors.toList());

        return ClubResponse.builder()
                .clubId(club.getClubId())
                .slug(club.getSlug())
                .experienceRef(club.getExperienceRef())
                .name(club.getName())
                .hostName(club.getHostName())
                .cadence(club.getCadence())
                .city(club.getCity())
                .neighborhood(club.getNeighborhood())
                .clubTag(club.getClubTag())
                .description(club.getDescription())
                .hostNote(club.getHostNote())
                .imageUrl(club.getImageUrl())
                .memberCount(club.getMemberCount())
                .postsCount(postsCount)
                .rsvpCount(rsvpCount)
                .pendingRequestsCount(pendingCount)
                .joinPolicy(normalizeJoinPolicy(club.getJoinPolicy()))
                .membershipStatus(normalizedStatus)
                .isJoined(STATUS_APPROVED.equals(normalizedStatus))
                .pullingUpInitials(initials)
                .pullingUpNames(names)
                .build();
    }

    private ClubMemberResponse toClubMemberResponse(ClubMembership m, CommunityClub club) {
        return ClubMemberResponse.builder()
                .membershipId(m.getMembershipId())
                .clubId(m.getClubId())
                .clubName(club != null ? club.getName() : "Weekend Club")
                .clubSlug(club != null ? club.getSlug() : null)
                .userId(m.getUserId())
                .userName(m.getUserName())
                .role(m.getRole() != null ? m.getRole() : "MEMBER")
                .status(m.getStatus() != null ? m.getStatus() : STATUS_APPROVED)
                .neighborhood(m.getNeighborhood())
                .sessionsAttended(m.getSessionsAttended() != null ? m.getSessionsAttended() : 0)
                .experienceLevel(m.getExperienceLevel())
                .comingSolo(m.getComingSolo() == null || m.getComingSolo())
                .joinNote(m.getJoinNote())
                .joinedAt(m.getJoinedAt())
                .build();
    }

    private PostResponse toPostResponseFast(ClubPost post, List<ClubPostReply> repliesRaw, boolean likedByMe) {
        List<PostResponse.ReplyResponse> replies = repliesRaw.stream()
                .sorted(Comparator.comparing(ClubPostReply::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder())))
                .map(r -> PostResponse.ReplyResponse.builder()
                        .replyId(r.getReplyId())
                        .postId(r.getPostId())
                        .authorId(r.getAuthorId())
                        .authorName(r.getAuthorName())
                        .content(r.getContent())
                        .createdAt(r.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return PostResponse.builder()
                .postId(post.getPostId())
                .clubId(post.getClubId())
                .authorId(post.getAuthorId())
                .authorName(post.getAuthorName())
                .tag(post.getTag())
                .content(post.getContent())
                .likesCount(post.getLikesCount())
                .likedByMe(likedByMe)
                .isPinned(post.getIsPinned())
                .createdAt(post.getCreatedAt())
                .replies(replies)
                .build();
    }

    private PollResponse toPollResponseFast(CommunityPoll poll, List<CommunityPollOption> options, UUID votedOptionId) {
        int totalVotes = options.stream().mapToInt(CommunityPollOption::getVotesCount).sum();
        return PollResponse.builder()
                .pollId(poll.getPollId())
                .clubId(poll.getClubId())
                .city(poll.getCity())
                .question(poll.getQuestion())
                .createdByName(poll.getCreatedByName())
                .createdAt(poll.getCreatedAt())
                .userVotedOptionId(votedOptionId)
                .totalVotes(totalVotes)
                .options(options.stream()
                        .map(o -> PollResponse.OptionResponse.builder()
                                .optionId(o.getOptionId())
                                .label(o.getLabel())
                                .votes(o.getVotesCount())
                                .build())
                        .collect(Collectors.toList()))
                .build();
    }
}
