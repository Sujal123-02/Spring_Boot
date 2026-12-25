package com.jetbrains.experience.enums;

public enum VibeTag {
    PULL_UP_SOLO("Pull up solo"),
    ZERO_GATEKEEPING("Zero gatekeeping"),
    GOLDEN_HOUR("Golden hour"),
    LOW_KEY_CHILL("Low-key & chill"),
    HIGH_ENERGY_SOCIAL("High-energy social"),
    CHAI_AND_YAP("Chai & yap"),
    BEGINNER_SAFE("Beginner safe"),
    PHONE_DOWN_VIBE("Phone-down vibe");

    private final String label;

    VibeTag(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
