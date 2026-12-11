package com.swifttrack.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class OpenRouteServiceClientTest {
    @Test
    void routeSamplesAreOrderedAndStayBetweenTheEndpoints() {
        List<OpenRouteServiceClient.Coordinate> route = List.of(
                new OpenRouteServiceClient.Coordinate(77.0, 12.0),
                new OpenRouteServiceClient.Coordinate(77.0, 13.0),
                new OpenRouteServiceClient.Coordinate(77.0, 14.0));

        List<OpenRouteServiceClient.Coordinate> checkpoints =
                OpenRouteServiceClient.sampleRoute(route, 6);

        assertEquals(6, checkpoints.size());
        double previousLatitude = 12.0;
        for (OpenRouteServiceClient.Coordinate checkpoint : checkpoints) {
            assertTrue(checkpoint.latitude() > previousLatitude);
            assertTrue(checkpoint.latitude() < 14.0);
            assertEquals(77.0, checkpoint.longitude(), 0.0001);
            previousLatitude = checkpoint.latitude();
        }
    }
}
