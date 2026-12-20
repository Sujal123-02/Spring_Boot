package com.jetbrains.community.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "community_poll_options")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommunityPollOption {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "option_id")
    private UUID optionId;

    @Column(name = "poll_id", nullable = false)
    private UUID pollId;

    @Column(nullable = false, length = 160)
    private String label;

    @Builder.Default
    @Column(name = "votes_count", nullable = false)
    private Integer votesCount = 0;
}
