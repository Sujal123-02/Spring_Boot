package com.springrest.venue.entities;

import jakarta.persistence.*;

import lombok.*;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.UUID;

@Entity
@Table(
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_venue_day",
                        columnNames = {"venue_id", "day_of_week"}
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
public class VenueOperatingHours {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID operatingHoursId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "venue_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_hours_venue")
    )
    private Venue venue;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 15)
    private DayOfWeek dayOfWeek;

    private LocalTime openingTime;

    private LocalTime closingTime;

    @Column(nullable = false)
    private boolean closed = false;
}