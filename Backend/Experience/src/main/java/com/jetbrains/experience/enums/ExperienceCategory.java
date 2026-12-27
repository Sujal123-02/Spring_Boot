package com.jetbrains.experience.enums;

public enum ExperienceCategory {
    OUTDOORS("Hiking & Treks"),
    SPORTS("Sports & Turf"),
    FITNESS("Fitness & Run Clubs"),
    WELLNESS("Yoga, Breathwork & Mindfulness"),
    CRAFTS("Pottery, Art & DIY Crafts"),
    FOOD("Food Walks, Tastings & Baking"),
    COFFEE("Coffee Labs & Cafe Socials"),
    BOARD_GAMES("Board Games & Tabletop"),
    MUSIC_STAGE("Music Jams, Open Mics & Comedy"),
    BOOKS_FILM("Book Clubs, Writing & Cinema"),
    PHOTOGRAPHY("Photo & Heritage Walks"),
    NATURE_ASTRO("Birding, Nature & Stargazing"),
    TECH_BUILD("Tech, Design & Co-Building"),
    VOLUNTEER("Volunteering & Community Impact"),
    OTHER("Other");

    private final String label;

    ExperienceCategory(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
