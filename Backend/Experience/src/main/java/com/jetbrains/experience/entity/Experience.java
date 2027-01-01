package com.jetbrains.experience.entity;

import com.jetbrains.experience.enums.ApprovalStatus;
import com.jetbrains.experience.enums.ExperienceCategory;
import com.jetbrains.experience.enums.ExperienceStatus;
import com.jetbrains.experience.enums.Visibility;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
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
    @Enumerated(EnumType.STRING)
    @Column(name = "category", length = 40)
    private ExperienceCategory category;

    @Column(name = "custom_category", length = 40)
    private String customCategory;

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

    @ElementCollection
    @CollectionTable(name = "experience_vibe_tags", joinColumns = @JoinColumn(name = "experience_id"))
    @Column(name = "tag", length = 60, nullable = false)
    @Builder.Default
    private Set<String> vibeTags = new HashSet<>();

    @ElementCollection
    @CollectionTable(name = "experience_included", joinColumns = @JoinColumn(name = "experience_id"))
    @Column(name = "item", length = 150)
    @Builder.Default
    private List<String> included = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "experience_requirements", joinColumns = @JoinColumn(name = "experience_id"))
    @Column(name = "requirement", length = 200)
    @Builder.Default
    private List<String> requirements = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "experience_gallery_images", joinColumns = @JoinColumn(name = "experience_id"))
    @Column(name = "image_url", length = 500)
    @Builder.Default
    private List<String> galleryImages = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "experience_itinerary", joinColumns = @JoinColumn(name = "experience_id"))
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<ExperienceItineraryItem> itinerary = new ArrayList<>();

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
