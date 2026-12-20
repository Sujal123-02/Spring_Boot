package com.jetbrains.community.config;

import com.jetbrains.community.entity.*;
import com.jetbrains.community.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Component
@RequiredArgsConstructor
public class CommunityDataSeeder implements CommandLineRunner {

    private final CommunityClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;
    private final ClubPostRepository postRepository;
    private final ClubPostReplyRepository replyRepository;
    private final ClubWeekendRsvpRepository rsvpRepository;
    private final CommunityPollRepository pollRepository;
    private final CommunityPollOptionRepository pollOptionRepository;

    private static final UUID DEMO_GUEST_UUID = UUID.fromString("22222222-2222-4222-8222-222222222222");
    private static final UUID DEMO_HOST_UUID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    private static final UUID SEED_USER_1 = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1");
    private static final UUID SEED_USER_2 = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2");
    private static final UUID SEED_USER_3 = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3");
    private static final UUID SEED_USER_4 = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4");
    private static final UUID SEED_USER_5 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb5");
    private static final UUID SEED_USER_6 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb6");
    private static final UUID SEED_USER_7 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb7");
    private static final UUID SEED_USER_8 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb8");
    private static final UUID SEED_USER_9 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb9");
    private static final UUID SEED_USER_10 = UUID.fromString("cccccccc-cccc-4ccc-8ccc-ccccccccccc1");
    private static final UUID SEED_USER_11 = UUID.fromString("cccccccc-cccc-4ccc-8ccc-ccccccccccc2");
    private static final UUID SEED_USER_12 = UUID.fromString("cccccccc-cccc-4ccc-8ccc-ccccccccccc3");

    private static final Set<String> APPROVAL_REQUIRED_SLUGS = Set.of();

    private record SeedMember(
            UUID userId, String name, String neighborhood, int sessions, String hobbyTag, boolean solo
    ) {}

    private record SeedReply(
            UUID authorId, String authorName, String content, long hoursAgo
    ) {}

    private record SeedPost(
            UUID authorId, String authorName, String tag, String content, int likes, long hoursAgo, List<SeedReply> replies
    ) {}

    @Override
    public void run(String... args) {
        if (clubRepository.count() == 0) {
            seedClubs();
        }
        syncJoinPoliciesAndSeedDirectory();
        if (pollRepository.count() == 0) {
            seedPolls();
        }
        seedClubExclusivePolls();
    }

    private void syncJoinPoliciesAndSeedDirectory() {
        Instant now = Instant.now();

        for (CommunityClub club : clubRepository.findAll()) {
            String desiredPolicy = APPROVAL_REQUIRED_SLUGS.contains(club.getSlug())
                    ? "APPROVAL_REQUIRED"
                    : "OPEN";
            if (club.getJoinPolicy() == null || !desiredPolicy.equals(club.getJoinPolicy())) {
                club.setJoinPolicy(desiredPolicy);
                clubRepository.save(club);
            }

            // Open join everywhere: auto-approve any legacy pending memberships
            membershipRepository.findByClubId(club.getClubId()).forEach(m -> {
                boolean dirty = false;
                if (m.getStatus() == null || m.getStatus().isBlank() || "PENDING".equalsIgnoreCase(m.getStatus())) {
                    m.setStatus("APPROVED");
                    dirty = true;
                }
                if (m.getNeighborhood() == null || m.getNeighborhood().isBlank()) {
                    m.setNeighborhood(club.getCity().equals("Mumbai") ? "Bandra West" : "Kothrud");
                    dirty = true;
                }
                if (m.getSessionsAttended() == null) {
                    m.setSessionsAttended("HOST".equalsIgnoreCase(m.getRole()) ? 18 : 3);
                    dirty = true;
                }
                if (dirty) {
                    membershipRepository.save(m);
                }
            });

            // Seed 11-12 realistic members per club (1 Host + 6 Frequent Regulars + 4 Recent Joiners)
            seedClubDirectory(club);

            // Ensure demo guest starts APPROVED in tabletop & bouldering for easy testing
            if ("club-tabletop".equals(club.getSlug()) || "club-bouldering".equals(club.getSlug())) {
                seedMemberIfAbsent(club.getClubId(), DEMO_GUEST_UUID, "Parth Deshmukh", "MEMBER", "APPROVED",
                        "Kothrud", 4, "Weekend Regular", true, null);
            }

            // All clubs are open join — no pending join requests seeded

            // Seed rich club-specific threads (4-5 per club) + inline replies + staggered timestamps
            seedClubThreadsAndReplies(club, now);

            // Stagger any pre-existing posts whose timestamps were all clustered near the same minute
            staggerExistingPostTimestampsIfClustered(club, now);

            // Ensure every club has starter weekend RSVPs for live avatar stacks
            if (rsvpRepository.countByClubId(club.getClubId()) == 0) {
                rsvpRepository.save(ClubWeekendRsvp.builder()
                        .clubId(club.getClubId()).userId(SEED_USER_1).userName("Rohan S.")
                        .neighborhood(club.getCity().equals("Mumbai") ? "Pali Hill" : "Kothrud").goingSolo(true).build());
                rsvpRepository.save(ClubWeekendRsvp.builder()
                        .clubId(club.getClubId()).userId(SEED_USER_2).userName("Aditi M.")
                        .neighborhood(club.getCity().equals("Mumbai") ? "Bandra West" : "Deccan").goingSolo(true).build());
            }
        }
    }

    private void seedClubDirectory(CommunityClub club) {
        boolean isMumbai = "Mumbai".equalsIgnoreCase(club.getCity());
        int hostHosted = switch (club.getSlug()) {
            case "club-racquet" -> 24;
            case "club-tabletop" -> 31;
            case "club-bouldering" -> 27;
            case "club-clay-coffee" -> 19;
            case "club-photowalk" -> 22;
            default -> 18;
        };

        seedMemberIfAbsent(club.getClubId(), DEMO_HOST_UUID, club.getHostName(), "HOST", "APPROVED",
                club.getNeighborhood(), hostHosted, "Verified Host", false, null);

        List<SeedMember> regulars = switch (club.getSlug()) {
            case "club-racquet" -> List.of(
                    new SeedMember(SEED_USER_1, "Arjun Nair", "Wakad", 9, "Dinks & Doubles", true),
                    new SeedMember(SEED_USER_3, "Priya Sharma", "Baner", 7, "All-Court Social", true),
                    new SeedMember(SEED_USER_5, "Karan Joshi", "Aundh", 6, "Topspin Serve", false),
                    new SeedMember(SEED_USER_6, "Sneha Kulkarni", "Balewadi", 5, "Third-Shot Drop", true),
                    new SeedMember(SEED_USER_7, "Varun Deshmukh", "Pashan", 8, "Kitchen Games", true),
                    new SeedMember(SEED_USER_8, "Nandini Rao", "Sus Road", 4, "Mixed Doubles", true),
                    // Recent Joiners
                    new SeedMember(SEED_USER_2, "Aditi Menon", "Baner", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Rishabh Jain", "Wakad", 2, "New to Pickleball", true),
                    new SeedMember(SEED_USER_10, "Isha Verma", "Hinjewadi", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Devansh Patil", "Aundh", 0, "Joining Sat", true)
            );
            case "club-bouldering" -> List.of(
                    new SeedMember(SEED_USER_1, "Rohan S.", "Kothrud", 11, "V3 Ridge Lines", true),
                    new SeedMember(SEED_USER_3, "Vikrant Gore", "Model Colony", 8, "Slab & Chemex", true),
                    new SeedMember(SEED_USER_5, "Tanaya Bhide", "Erandwane", 6, "V1–V2 Social", true),
                    new SeedMember(SEED_USER_6, "Nikhil Pawar", "Bavdhan", 7, "Outdoor Spotter", false),
                    new SeedMember(SEED_USER_7, "Sanya Dixit", "Deccan", 5, "Pour-Over Fan", true),
                    new SeedMember(SEED_USER_8, "Omkar Kale", "Shivajinagar", 4, "Dawn Climber", true),
                    new SeedMember(SEED_USER_2, "Aditi M.", "Deccan", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Atharva Joshi", "Kothrud", 2, "Beginner", true),
                    new SeedMember(SEED_USER_10, "Maya Iyer", "Karve Nagar", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Harshvardhan S.", "Baner", 0, "New Member", true)
            );
            case "club-tabletop" -> List.of(
                    new SeedMember(SEED_USER_1, "Rohan S.", "Kothrud", 10, "Catan & Euro", true),
                    new SeedMember(SEED_USER_3, "Siddharth P.", "Viman Nagar", 8, "Social Deduction", true),
                    new SeedMember(SEED_USER_5, "Neha K.", "Kalyani Nagar", 9, "Cascadia & Azul", false),
                    new SeedMember(SEED_USER_6, "Aryan Mehta", "Koregaon Park", 6, "Rules Teacher", true),
                    new SeedMember(SEED_USER_7, "Rhea Kapoor", "Magarpatta", 5, "Co-Op Nights", true),
                    new SeedMember(SEED_USER_8, "Pranav Gokhale", "Camp", 4, "Strategy Buff", true),
                    new SeedMember(SEED_USER_2, "Aditi M.", "Deccan", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Kritika Shah", "Koregaon Park", 2, "Party Games", true),
                    new SeedMember(SEED_USER_10, "Tejas Kulkarni", "Hadapsar", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Suhani Rao", "Boat Club", 0, "New Member", true)
            );
            case "club-clay-coffee" -> List.of(
                    new SeedMember(SEED_USER_1, "Kavya R.", "Baner", 7, "Wheel Thrower", true),
                    new SeedMember(SEED_USER_3, "Rutuja Patwardhan", "Aundh", 6, "Glaze Nerd", true),
                    new SeedMember(SEED_USER_5, "Aarav Deshpande", "Balewadi", 5, "Hand-Building", false),
                    new SeedMember(SEED_USER_6, "Shruti Sane", "Pashan", 8, "Chai & Clay", true),
                    new SeedMember(SEED_USER_7, "Kunal Joshi", "Prabhat Road", 4, "Espresso Cups", true),
                    new SeedMember(SEED_USER_8, "Pooja Naik", "Aundh", 5, "Slow Craft", true),
                    new SeedMember(SEED_USER_2, "Aditi M.", "Deccan", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Anisha Sen", "Baner", 2, "Beginner", true),
                    new SeedMember(SEED_USER_10, "Mihir Kulkarni", "Wakad", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Radhika M.", "Aundh", 0, "New Member", true)
            );
            case "club-photowalk" -> List.of(
                    new SeedMember(SEED_USER_1, "Aarav K.", "Bandra West", 9, "35mm Film", true),
                    new SeedMember(SEED_USER_3, "Zoya Ansari", "Pali Hill", 7, "Street Light", true),
                    new SeedMember(SEED_USER_5, "Rehan Merchant", "Khar", 6, "Mirrorless", false),
                    new SeedMember(SEED_USER_6, "Tara Singhania", "Santacruz", 5, "Analog B&W", true),
                    new SeedMember(SEED_USER_7, "Kabir Sethi", "Juhu", 8, "Birding Lens", true),
                    new SeedMember(SEED_USER_8, "Naina D'Souza", "Bandra East", 4, "iPhone Editorial", true),
                    new SeedMember(SEED_USER_2, "Aditi M.", "Bandra West", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Yash Malhotra", "Andheri West", 2, "Phone Shooter", true),
                    new SeedMember(SEED_USER_10, "Anvi Rao", "Dadar", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Devika Nair", "Matunga", 0, "New Member", true)
            );
            default -> List.of(
                    new SeedMember(SEED_USER_1, "Ananya Joshi", "FC Road", 8, "Wada History", true),
                    new SeedMember(SEED_USER_3, "Devika R.", "Sadashiv Peth", 6, "Old Cafes", true),
                    new SeedMember(SEED_USER_5, "Soham Apte", "Deccan", 7, "Architecture", false),
                    new SeedMember(SEED_USER_6, "Gauri Lele", "Kothrud", 5, "Sketch Walk", true),
                    new SeedMember(SEED_USER_7, "Chinmay B.", "Prabhat Road", 4, "Misal Scout", true),
                    new SeedMember(SEED_USER_8, "Minal Kulkarni", "Shivajinagar", 5, "Story Collector", true),
                    new SeedMember(SEED_USER_2, "Aditi M.", isMumbai ? "Bandra West" : "Deccan", 1, "First-Timer", true),
                    new SeedMember(SEED_USER_9, "Raghav Rao", "Law College Rd", 2, "New Walker", true),
                    new SeedMember(SEED_USER_10, "Sana Shaikh", "Camp", 1, "Solo Joiner", true),
                    new SeedMember(SEED_USER_11, "Vedant Joshi", "Kothrud", 0, "New Member", true)
            );
        };

        for (SeedMember sm : regulars) {
            seedMemberIfAbsent(club.getClubId(), sm.userId(), sm.name(), "MEMBER", "APPROVED",
                    sm.neighborhood(), sm.sessions(), sm.hobbyTag(), sm.solo(), null);
        }
    }

    private void seedClubThreadsAndReplies(CommunityClub club, Instant now) {
        List<SeedPost> blueprint = switch (club.getSlug()) {
            case "club-racquet" -> List.of(
                    new SeedPost(SEED_USER_1, "Arjun Nair", "Carpool",
                            "Heading from Wakad (Datta Mandir Rd) at 4:30 PM — can pick up 2 folks along Baner Road.",
                            6, 2, List.of(
                                    new SeedReply(SEED_USER_2, "Aditi Menon", "Count me in! Can meet outside Pancard Club junction at 4:40?", 1),
                                    new SeedReply(SEED_USER_1, "Arjun Nair", "Perfect, 1 seat left if anyone else needs a lift.", 1)
                            )),
                    new SeedPost(SEED_USER_3, "Priya Sharma", "Going Solo",
                            "Complete beginner joining solo this Saturday — heard everyone rotates partners every game?",
                            9, 7, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "100% — we mix skill levels every 15 mins so nobody waits on the sidelines. Welcome!", 5)
                            )),
                    new SeedPost(SEED_USER_5, "Karan Joshi", "Gear Swap",
                            "Bringing 2 extra carbon paddles and a fresh tube of outdoor Franklin balls if anyone wants to test them.",
                            5, 22, List.of(
                                    new SeedReply(SEED_USER_9, "Rishabh Jain", "Would love to try the carbon paddle before buying my first one!", 19)
                            )),
                    new SeedPost(SEED_USER_7, "Varun Deshmukh", "Question",
                            "Are court lights bright enough if we stretch the last doubles rally past 6:45 PM?",
                            4, 48, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Yep, LED floodlights kick on automatically at 6:15 PM on Courts 2 & 3.", 44)
                            )),
                    new SeedPost(SEED_USER_6, "Sneha Kulkarni", "Going Solo",
                            "Post-match iced lime tonic spot across the street was such a vibe last weekend — staying after again!",
                            7, 94, List.of())
            );
            case "club-bouldering" -> List.of(
                    new SeedPost(SEED_USER_1, "Rohan S.", "Carpool",
                            "Driving from Kothrud (Karve Statue) at 6:05 AM — 2 spots open with crash-pad space in the boot.",
                            7, 3, List.of(
                                    new SeedReply(SEED_USER_10, "Maya Iyer", "I'd love a seat if one is still free! Coming from Karve Nagar.", 2)
                            )),
                    new SeedPost(SEED_USER_2, "Aditi M.", "Going Solo",
                            "First time bouldering this Saturday — nervous about grip strength but excited to meet everyone at the gate.",
                            11, 8, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Zero stress Aditi! We start on V0 traverses and teach footwork first. Coffee's waiting after!", 6),
                                    new SeedReply(SEED_USER_5, "Tanaya Bhide", "I started 6 weeks ago barely holding on — you'll have the best morning.", 4)
                            )),
                    new SeedPost(SEED_USER_3, "Vikrant Gore", "Gear Swap",
                            "Have a spare chalk bag + size UK 8 climbing shoes washed and ready if a first-timer wants to borrow.",
                            6, 26, List.of()),
                    new SeedPost(SEED_USER_7, "Sanya Dixit", "Question",
                            "Bringing an extra steel mug — is the Araku Chemex medium or light roast this week?",
                            5, 51, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Light-medium washed Araku! Tasting notes of orange peel and jaggery.", 46)
                            )),
                    new SeedPost(SEED_USER_6, "Nikhil Pawar", "Going Solo",
                            "Heading up solo from Bavdhan — anyone doing a quick stretch warm-up near the trailhead arch at 6:20?",
                            4, 96, List.of())
            );
            case "club-tabletop" -> List.of(
                    new SeedPost(SEED_USER_3, "Siddharth P.", "Going Solo",
                            "Coming solo from Viman Nagar — down for Catan, Cascadia, or a chaotic round of Secret Hitler!",
                            8, 2, List.of(
                                    new SeedReply(SEED_USER_6, "Aryan Mehta", "I'm teaching Cascadia on Table 2 at 6:15 PM — save you a chair!", 1)
                            )),
                    new SeedPost(SEED_USER_5, "Neha K.", "Question",
                            "Is Lane 6 two-wheeler parking right outside Dice & Drip or better to park by the side lane?",
                            4, 9, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Spot right beside the bamboo gate holds ~12 scooters. Reach 10 mins early and you're sorted!", 7)
                            )),
                    new SeedPost(SEED_USER_1, "Rohan S.", "Carpool",
                            "Taking a cab from Kothrud / Deccan around 5:20 PM — room for 2 more to split the fare.",
                            5, 25, List.of(
                                    new SeedReply(SEED_USER_10, "Tejas Kulkarni", "Splitting from Deccan sounds great — messaging on the board at 5 PM.", 22)
                            )),
                    new SeedPost(SEED_USER_7, "Rhea Kapoor", "Gear Swap",
                            "Bringing my travel copy of Wavelength and Coup if Table 3 wants a fast warm-up before Catan.",
                            6, 52, List.of()),
                    new SeedPost(SEED_USER_9, "Kritika Shah", "Going Solo",
                            "Loved last Saturday's 5-min rule teach — zero awkwardness even though I didn't know anyone!",
                            10, 92, List.of())
            );
            case "club-clay-coffee" -> List.of(
                    new SeedPost(SEED_USER_1, "Kavya R.", "Carpool",
                            "Taking a cab from Baner High Street around 10:05 AM if anyone wants to split.",
                            5, 3, List.of(
                                    new SeedReply(SEED_USER_9, "Anisha Sen", "Yes please! Near Balewadi Phata or Baner D-Mart?", 2)
                            )),
                    new SeedPost(SEED_USER_10, "Mihir Kulkarni", "Question",
                            "How long do our wheel-thrown mugs take to dry and get kiln-fired for pickup?",
                            4, 14, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Usually 12–14 days for bisque + glaze firing. We message you on the board for pickup day!", 11)
                            )),
                    new SeedPost(SEED_USER_6, "Shruti Sane", "Going Solo",
                            "Solo Sunday morning is my favorite reset — bringing my tote bag for last month's glazed bowls too.",
                            8, 29, List.of()),
                    new SeedPost(SEED_USER_3, "Rutuja Patwardhan", "Gear Swap",
                            "Got 2 spare cotton studio aprons if anyone forgets to wear clothes they don't mind dusting with clay.",
                            3, 56, List.of())
            );
            case "club-photowalk" -> List.of(
                    new SeedPost(SEED_USER_3, "Zoya Ansari", "Going Solo",
                            "Bringing a 35mm film camera from Bandra West — happy to walk together from Pali Naka!",
                            9, 2, List.of(
                                    new SeedReply(SEED_USER_8, "Naina D'Souza", "I'm walking from Pali Naka at 6 AM with just my phone — let's meet by the bakery?", 1)
                            )),
                    new SeedPost(SEED_USER_1, "Aarav K.", "Gear Swap",
                            "Happy to lend a spare 50mm f/1.8 Nikon lens if anyone wants to try morning portraits.",
                            7, 10, List.of(
                                    new SeedReply(SEED_USER_9, "Yash Malhotra", "Would love to try it for 20 mins on the promenade!", 8)
                            )),
                    new SeedPost(SEED_USER_5, "Rehan Merchant", "Question",
                            "Are we grabbing filter coffee at the same Pali Hill spot after the frame review?",
                            5, 28, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Always! Reserved the shaded outdoor table for 10 folks at 8:15 AM.", 24)
                            )),
                    new SeedPost(SEED_USER_7, "Kabir Sethi", "Carpool",
                            "Leaving Juhu Tara Rd at 5:45 AM — room for 2 along Khar / Carter Road.",
                            4, 70, List.of())
            );
            default -> List.of(
                    new SeedPost(SEED_USER_1, "Ananya Joshi", "Question",
                            "Are phone cameras fine or should I bring my mirrorless for the wada courtyards?",
                            6, 4, List.of(
                                    new SeedReply(DEMO_HOST_UUID, club.getHostName(), "Phone cameras are awesome for the tight wooden lanes — bring a small sling if you carry a lens.", 2)
                            )),
                    new SeedPost(SEED_USER_3, "Devika R.", "Going Solo",
                            "Joining solo from FC Road — excited for the courtyard cold brew & warm bun maska stop!",
                            8, 12, List.of(
                                    new SeedReply(SEED_USER_6, "Gauri Lele", "Same! Walking over from Deccan, see you by Shaniwar Wada gate.", 9)
                            )),
                    new SeedPost(SEED_USER_5, "Soham Apte", "Gear Swap",
                            "Bringing extra mini sketchbooks and micron pens for anyone who wants to doodle the carvings.",
                            5, 31, List.of()),
                    new SeedPost(SEED_USER_7, "Chinmay B.", "Carpool",
                            "Rickshaw share from Prabhat Road / Bhandarkar Rd at 7:05 AM — 2 seats open.",
                            3, 74, List.of())
            );
        };

        List<ClubPost> existing = postRepository.findByClubIdOrderByIsPinnedDescCreatedAtDesc(club.getClubId());
        Set<String> existingContents = new HashSet<>();
        for (ClubPost ep : existing) {
            existingContents.add(ep.getContent());
        }

        for (SeedPost sp : blueprint) {
            ClubPost post = existing.stream()
                    .filter(p -> p.getContent().equals(sp.content()))
                    .findFirst()
                    .orElse(null);

            if (post == null) {
                post = postRepository.save(ClubPost.builder()
                        .clubId(club.getClubId())
                        .authorId(sp.authorId())
                        .authorName(sp.authorName())
                        .tag(sp.tag())
                        .content(sp.content())
                        .likesCount(sp.likes())
                        .createdAt(now.minus(Duration.ofHours(sp.hoursAgo())))
                        .build());
                existingContents.add(sp.content());
            }

            if (replyRepository.findByPostIdOrderByCreatedAtAsc(post.getPostId()).isEmpty() && !sp.replies().isEmpty()) {
                for (SeedReply sr : sp.replies()) {
                    replyRepository.save(ClubPostReply.builder()
                            .postId(post.getPostId())
                            .authorId(sr.authorId())
                            .authorName(sr.authorName())
                            .content(sr.content())
                            .createdAt(now.minus(Duration.ofHours(sr.hoursAgo())))
                            .build());
                }
            }
        }
    }

    private void staggerExistingPostTimestampsIfClustered(CommunityClub club, Instant now) {
        List<ClubPost> posts = postRepository.findByClubIdOrderByIsPinnedDescCreatedAtDesc(club.getClubId());
        if (posts.size() < 2) return;

        // If all posts are younger than 90 minutes, spread them naturally over the past 4 days
        long[] hourOffsets = {2, 6, 23, 49, 95, 118};
        boolean allRecent = posts.stream().allMatch(p ->
                p.getCreatedAt() == null || Duration.between(p.getCreatedAt(), now).toMinutes() < 90
        );
        if (!allRecent) return;

        for (int i = 0; i < posts.size(); i++) {
            ClubPost p = posts.get(i);
            long offsetHrs = hourOffsets[i % hourOffsets.length];
            p.setCreatedAt(now.minus(Duration.ofHours(offsetHrs)));
            postRepository.save(p);
        }
    }

    private void seedMemberIfAbsent(
            UUID clubId,
            UUID userId,
            String userName,
            String role,
            String status,
            String neighborhood,
            int sessionsAttended,
            String experienceLevel,
            boolean comingSolo,
            String joinNote
    ) {
        if (membershipRepository.findByClubIdAndUserId(clubId, userId).isPresent()) {
            return;
        }
        membershipRepository.save(ClubMembership.builder()
                .clubId(clubId)
                .userId(userId)
                .userName(userName)
                .role(role)
                .status(status)
                .neighborhood(neighborhood)
                .sessionsAttended(sessionsAttended)
                .experienceLevel(experienceLevel)
                .comingSolo(comingSolo)
                .joinNote(joinNote)
                .build());
    }

    private void seedClubs() {
        clubRepository.save(CommunityClub.builder()
                .slug("club-bouldering")
                .experienceRef("Sunrise Bouldering & Artisan Chemex Pour-Over Lab")
                .name("ARAI Dawn Bouldering Collective")
                .hostName("Anand Kulkarni")
                .cadence("Every Saturday · 6:30 AM")
                .city("Pune")
                .neighborhood("ARAI Hills Trailhead")
                .clubTag("Solo-first circle")
                .joinPolicy("OPEN")
                .description("First-light volcanic rock climbs followed by hand-ground Araku pour-overs under the banyan grove.")
                .hostNote("Bring grippy closed-toe shoes this Saturday — the morning dew clears by 6:45 AM and the basalt friction is awesome right now.")
                .imageUrl("/media/exp-trek.jpg")
                .memberCount(38)
                .build());

        clubRepository.save(CommunityClub.builder()
                .slug("club-tabletop")
                .experienceRef("Koregaon Park Saturday Twilight Board Game Cafe & Gelato Social")
                .name("Koregaon Park Tabletop Society")
                .hostName("Rishi & Tanya")
                .cadence("Every Saturday · 6:00 PM")
                .city("Pune")
                .neighborhood("Lane 6, Koregaon Park")
                .clubTag("Zero gatekeeping")
                .joinPolicy("OPEN")
                .description("Strategy & social deduction tables with 5-minute rule coaching and cold brew pairings. 70% join solo.")
                .hostNote("We added two fresh copies of Cascadia and Wavelength to the vault this week. Come 10 mins early for iced pour-overs!")
                .imageUrl("/media/exp-boardgames.jpg")
                .memberCount(54)
                .build());

        clubRepository.save(CommunityClub.builder()
                .slug("club-clay-coffee")
                .experienceRef("Terracotta Wheel Throwing & Wood-Fired Chai Social")
                .name("Pune Pour-Over & Clay Club")
                .hostName("Tanvi Deshpande")
                .cadence("Every Sunday · 10:30 AM")
                .city("Pune")
                .neighborhood("Aundh Ceramic Studio")
                .clubTag("Slow craft & yap")
                .joinPolicy("OPEN")
                .description("Unhurried wheel-throwing mornings paired with warm masala chai and acoustic studio playlists.")
                .hostNote("Trim your nails short before Sunday morning if possible — makes centering terracotta clay on the wheel way easier.")
                .imageUrl("/media/exp-pottery.jpg")
                .memberCount(29)
                .build());

        clubRepository.save(CommunityClub.builder()
                .slug("club-heritage")
                .experienceRef("Old Pune Heritage Walk, Secret Wada Courtyards & Misal Crawl")
                .name("Old Pune Heritage Walkers")
                .hostName("Meera & Dev")
                .cadence("Every Saturday · 7:30 AM")
                .city("Pune")
                .neighborhood("Kasba Peth & Shaniwar Wada")
                .clubTag("Sunday reset")
                .joinPolicy("OPEN")
                .description("Early morning architectural alleys, wada courtyards, and specialty roast flights before traffic wakes.")
                .hostNote("We are finishing Saturday's walk inside a 140-year-old courtyard for cold brew and warm bun maska.")
                .imageUrl("/media/exp-coffee-walk.jpg")
                .memberCount(41)
                .build());

        clubRepository.save(CommunityClub.builder()
                .slug("club-photowalk")
                .experienceRef("Pashan Lake Dawn Birding & Wildlife Lens Craft")
                .name("Golden Hour Street & Birding Circle")
                .hostName("Vikram & Sana")
                .cadence("Every Sunday · 6:15 AM")
                .city("Mumbai")
                .neighborhood("Pali Hill & Carter Promenade")
                .clubTag("Film + phone friendly")
                .joinPolicy("OPEN")
                .description("Framing early-morning street life and coastal light across analog, mirrorless, and phone cameras.")
                .hostNote("Sunrise hits Carter Road around 6:35 AM this week — meet near the amphitheatre steps for a quick 5-min lens briefing.")
                .imageUrl("/media/exp-photowalk.jpg")
                .memberCount(33)
                .build());

        clubRepository.save(CommunityClub.builder()
                .slug("club-racquet")
                .experienceRef("Baner Saturday Sunset Pickleball & Craft Tonic Social")
                .name("Baner Sunset Racquet Social")
                .hostName("Kabir Mehta")
                .cadence("Every Saturday · 5:00 PM")
                .city("Pune")
                .neighborhood("Baner Pickleball Courts")
                .clubTag("Zero-ego rallies")
                .joinPolicy("OPEN")
                .description("Friendly rotating doubles rallies for beginners and intermediates followed by iced electrolytes.")
                .hostNote("Extra Selkirk paddles and court balls are already packed — just wear non-marking sneakers and bring water.")
                .imageUrl("/media/exp-turf-sports.jpg")
                .memberCount(48)
                .build());
    }

    private void seedClubExclusivePolls() {
        List<CommunityPoll> existingPolls = pollRepository.findByIsActiveTrueOrderByCreatedAtDesc();
        Set<UUID> clubsWithPolls = new HashSet<>();
        for (CommunityPoll p : existingPolls) {
            if (p.getClubId() != null) {
                clubsWithPolls.add(p.getClubId());
            }
        }

        for (CommunityClub club : clubRepository.findAll()) {
            if (clubsWithPolls.contains(club.getClubId())) {
                continue;
            }

            String question;
            List<Map.Entry<String, Integer>> options;
            switch (club.getSlug()) {
                case "club-racquet" -> {
                    question = "This Saturday's Court Format?";
                    options = List.of(
                            Map.entry("Mixed Rotating Doubles", 14),
                            Map.entry("King of the Court", 9),
                            Map.entry("Beginner Dinks Clinic", 11)
                    );
                }
                case "club-bouldering" -> {
                    question = "Post-Climb Brew This Saturday?";
                    options = List.of(
                            Map.entry("Araku Chemex Pour-Over", 12),
                            Map.entry("Cold Brew Tonic", 7),
                            Map.entry("Filter Kaapi & Sourdough", 9)
                    );
                }
                case "club-tabletop" -> {
                    question = "Main Table Game for Lane 6?";
                    options = List.of(
                            Map.entry("Catan + Seafarers", 16),
                            Map.entry("Secret Hitler (10p)", 13),
                            Map.entry("Cascadia Chill Table", 10)
                    );
                }
                case "club-clay-coffee" -> {
                    question = "Next Sunday's Glaze Color?";
                    options = List.of(
                            Map.entry("Coastal Teal Speckle", 11),
                            Map.entry("Matte Warm Sand", 8),
                            Map.entry("Terracotta Natural", 6)
                    );
                }
                case "club-photowalk" -> {
                    question = "Sunday Golden-Hour Route?";
                    options = List.of(
                            Map.entry("Carter Rd → Pali Hill", 13),
                            Map.entry("Bandstand → Mount Mary", 9),
                            Map.entry("Ranwar Village Alleys", 10)
                    );
                }
                default -> {
                    question = "Post-Walk Breakfast Stop?";
                    options = List.of(
                            Map.entry("Bedekar-Style Misal", 15),
                            Map.entry("Cold Brew & Bun Maska", 12),
                            Map.entry("Irani Chai & Khari", 8)
                    );
                }
            }

            CommunityPoll savedPoll = pollRepository.save(CommunityPoll.builder()
                    .city(club.getCity())
                    .clubId(club.getClubId())
                    .question(question)
                    .createdByUserId(DEMO_HOST_UUID)
                    .createdByName(club.getHostName())
                    .isActive(true)
                    .build());

            for (Map.Entry<String, Integer> opt : options) {
                pollOptionRepository.save(CommunityPollOption.builder()
                        .pollId(savedPoll.getPollId())
                        .label(opt.getKey())
                        .votesCount(opt.getValue())
                        .build());
            }
        }
    }

    private void seedPolls() {
        CommunityPoll punePoll = pollRepository.save(CommunityPoll.builder()
                .city("Pune")
                .question("Next Sunday's Morning Route?")
                .createdByName("Weekend Team")
                .isActive(true)
                .build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(punePoll.getPollId()).label("ARAI Hills + Chemex").votesCount(18).build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(punePoll.getPollId()).label("Vetal Tekdi + Filter Coffee").votesCount(14).build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(punePoll.getPollId()).label("Pashan Lake Birding").votesCount(9).build());

        CommunityPoll mumbaiPoll = pollRepository.save(CommunityPoll.builder()
                .city("Mumbai")
                .question("Next Saturday's Evening Social?")
                .createdByName("Weekend Team")
                .isActive(true)
                .build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(mumbaiPoll.getPollId()).label("Bandra Board Games").votesCount(21).build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(mumbaiPoll.getPollId()).label("Carter Road Photowalk").votesCount(15).build());
        pollOptionRepository.save(CommunityPollOption.builder().pollId(mumbaiPoll.getPollId()).label("Juhu Pottery & Chai").votesCount(12).build());
    }
}