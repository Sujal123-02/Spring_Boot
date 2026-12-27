package com.springrest.venue.enums;

public enum VenueType {
    CAFE("Cafe / Coffee Space"),
    SPORTS_FACILITY("Sports & Fitness Facility"),
    AUDITORIUM("Auditorium"),
    EVENT_SPACE("Event Space / Hall"),
    WORKSHOP_STUDIO("Workshop / Craft Studio"),
    WELLNESS_STUDIO("Wellness / Yoga Studio"),
    HOME_STUDIO("Home Studio / Private Space"),
    ROOFTOP_OR_TERRACE("Rooftop / Terrace"),
    FARM_OR_RETREAT("Farm / Nature Retreat"),
    CULTURAL_SPACE("Gallery / Bookstore / Cultural Space"),
    RESTAURANT("Restaurant / Kitchen"),
    OUTDOOR_LOCATION("Outdoor Location / Trailhead"),
    CO_WORKING_SPACE("Co-working Space"),
    OTHER("Other");

    private final String label;

    VenueType(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
