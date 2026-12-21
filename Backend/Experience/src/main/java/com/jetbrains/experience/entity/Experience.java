package com.jetbrains.experience.entity;

import com.jetbrains.experience.enums.ApprovalStatus;
import com.jetbrains.experience.enums.ExperienceStatus;
import com.jetbrains.experience.enums.Visibility;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "experiences")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Experience {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "experience_id")
    private UUID experienceId;

    @NotNull(message = "Organizer ID is mandatory")
    @Column(name = "organizer_id")
    private UUID organizerId;

    @NotNull(message = "Category is mandatory")
    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;

    @NotNull(message = "Venue ID is mandatory")
    @Column(name = "venue_id")
    private UUID venueId;

    @NotBlank(message = "Title cannot be blank")
    @Column(name = "title")
    private String title;

    @Column(name = "description")
    private String description;

    @Column(name = "cover_img")
    private String coverImage;

    @NotNull(message = "Visibility is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "visibility")
    private Visibility visibility = Visibility.PUBLIC;

    @NotNull(message = "Approval status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "approval_status")
    private ApprovalStatus approvalStatus = ApprovalStatus.PENDING;

    @NotNull(message = "Experience status is required")
    @Enumerated(EnumType.STRING)
    @Builder.Default
    @Column(name = "status")
    private ExperienceStatus status = ExperienceStatus.DRAFT;

    @CreationTimestamp
    @Column(name = "created_at")
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private Instant updatedAt;
}
