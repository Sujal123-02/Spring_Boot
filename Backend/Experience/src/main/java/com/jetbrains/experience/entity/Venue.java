package com.jetbrains.experience.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "venues")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Venue {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "venue_id")
    private UUID venueId;

    @NotBlank(message = "Venue name cannot be blank")
    @Column(name = "name")
    private String name;

    @NotBlank(message = "Address cannot be blank")
    @Column(name = "address")
    private String address;

    @NotBlank(message = "City cannot be blank")
    @Column(name = "city")
    private String city;

    @NotNull(message = "Latitude is required")
    @Column(name = "latitude")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    @Column(name = "longitude")
    private Double longitude;

    @Column(name = "amenities")
    private String amenities;

    @OneToMany(mappedBy = "venue")
    private List<ExperienceSession> sessions = new ArrayList<>();
}
