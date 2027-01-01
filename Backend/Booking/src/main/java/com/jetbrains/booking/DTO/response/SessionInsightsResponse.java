package com.jetbrains.booking.DTO.response;


public record SessionInsightsResponse(

        Long totalParticipants,

        Long soloParticipants

) {
}