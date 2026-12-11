package com.swifttrack.service;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class OpenRouteServiceClient {
    private static final int CHECKPOINT_COUNT = 6;

    private final RestClient restClient;
    private final String apiKey;

    public OpenRouteServiceClient(
            RestClient.Builder builder,
            @Value("${app.openrouteservice.api-key:}") String apiKey,
            @Value("${app.openrouteservice.base-url:https://api.openrouteservice.org}") String baseUrl) {
        this.restClient = builder.baseUrl(baseUrl).build();
        this.apiKey = apiKey;
    }

    public List<String> checkpoints(String originCity, String destinationCity) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Route checkpoints are unavailable until OpenRouteService is configured.");
        }
        if (originCity == null || originCity.isBlank()
                || destinationCity == null || destinationCity.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Origin and destination cities are required to create route checkpoints.");
        }

        try {
            Coordinate origin = geocode(originCity);
            Coordinate destination = geocode(destinationCity);
            List<Coordinate> route = route(origin, destination);
            List<Coordinate> samples = sampleRoute(route, CHECKPOINT_COUNT);
            return resolveCheckpointNames(samples);
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "OpenRouteService could not create checkpoints for this route.", exception);
        }
    }

    private Coordinate geocode(String city) {
        JsonNode response = restClient.get()
                .uri(uri -> uri.path("/geocode/search")
                        .queryParam("text", city.trim() + ", India")
                        .queryParam("boundary.country", "IND")
                        .queryParam("size", 1)
                        .build())
                .header("Authorization", apiKey)
                .retrieve()
                .body(JsonNode.class);
        JsonNode feature = response == null ? null : response.path("features").path(0);
        if (feature == null || feature.isMissingNode()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Could not locate " + city + " in India.");
        }
        String countryCode = feature.path("properties").path("country_a").asText();
        if (!countryCode.isBlank() && !countryCode.equalsIgnoreCase("IND")) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "Route endpoints must be in India.");
        }
        return coordinate(feature.path("geometry").path("coordinates"));
    }

    private List<Coordinate> route(Coordinate origin, Coordinate destination) {
        JsonNode response = restClient.post()
                .uri("/v2/directions/driving-car/geojson")
                .header("Authorization", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("coordinates", List.of(
                        List.of(origin.longitude(), origin.latitude()),
                        List.of(destination.longitude(), destination.latitude()))))
                .retrieve()
                .body(JsonNode.class);
        JsonNode coordinates = response == null
                ? null : response.path("features").path(0).path("geometry").path("coordinates");
        if (coordinates == null || !coordinates.isArray() || coordinates.size() < 2) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "OpenRouteService did not return a drivable route between these cities.");
        }

        List<Coordinate> points = new ArrayList<>(coordinates.size());
        coordinates.forEach(point -> points.add(coordinate(point)));
        return points;
    }

    private List<String> resolveCheckpointNames(List<Coordinate> samples) {
        List<String> names = new ArrayList<>(samples.size());
        Set<String> normalizedNames = new HashSet<>();
        for (Coordinate sample : samples) {
            JsonNode response = restClient.get()
                    .uri(uri -> uri.path("/geocode/reverse")
                            .queryParam("point.lon", sample.longitude())
                            .queryParam("point.lat", sample.latitude())
                            .queryParam("boundary.country", "IND")
                            .queryParam("layers", "venue,neighbourhood,locality,localadmin,county,region")
                            .queryParam("size", 5)
                            .build())
                    .header("Authorization", apiKey)
                    .retrieve()
                    .body(JsonNode.class);
            String name = checkpointName(response, normalizedNames);
            if (name == null) {
                throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                        "OpenRouteService could not identify six distinct places along this route.");
            }
            names.add(name);
            normalizedNames.add(normalize(name));
        }
        return List.copyOf(names);
    }

    private static String checkpointName(JsonNode response, Set<String> usedNames) {
        JsonNode features = response == null ? null : response.path("features");
        if (features == null || !features.isArray()) {
            return null;
        }
        for (JsonNode feature : features) {
            JsonNode properties = feature.path("properties");
            List<String> candidates = List.of(
                    text(properties, "locality"),
                    text(properties, "neighbourhood"),
                    text(properties, "name"),
                    text(properties, "localadmin"),
                    text(properties, "county"),
                    text(properties, "region"));
            for (String candidate : candidates) {
                if (!candidate.isBlank() && !usedNames.contains(normalize(candidate))) {
                    return candidate;
                }
            }
            String place = candidates.stream().filter(value -> !value.isBlank()).findFirst().orElse("");
            if (!place.isBlank()) {
                for (String qualifier : candidates) {
                    if (!qualifier.isBlank() && !place.equalsIgnoreCase(qualifier)) {
                        String combined = place + ", " + qualifier;
                        if (!usedNames.contains(normalize(combined))) {
                            return combined;
                        }
                    }
                }
            }
        }
        return null;
    }

    static List<Coordinate> sampleRoute(List<Coordinate> route, int count) {
        if (route.size() < 2 || count < 1) {
            throw new IllegalArgumentException("A route needs at least two points and one checkpoint.");
        }
        double[] segmentLengths = new double[route.size() - 1];
        double totalDistance = 0;
        for (int index = 0; index < segmentLengths.length; index++) {
            segmentLengths[index] = distance(route.get(index), route.get(index + 1));
            totalDistance += segmentLengths[index];
        }
        if (totalDistance == 0) {
            throw new IllegalArgumentException("The route has no distance.");
        }

        List<Coordinate> samples = new ArrayList<>(count);
        for (int sampleIndex = 1; sampleIndex <= count; sampleIndex++) {
            double targetDistance = totalDistance * sampleIndex / (count + 1.0);
            double traversed = 0;
            for (int segment = 0; segment < segmentLengths.length; segment++) {
                double length = segmentLengths[segment];
                if (traversed + length >= targetDistance) {
                    double fraction = length == 0 ? 0 : (targetDistance - traversed) / length;
                    Coordinate start = route.get(segment);
                    Coordinate end = route.get(segment + 1);
                    samples.add(new Coordinate(
                            start.longitude() + (end.longitude() - start.longitude()) * fraction,
                            start.latitude() + (end.latitude() - start.latitude()) * fraction));
                    break;
                }
                traversed += length;
            }
        }
        if (samples.size() != count) {
            throw new IllegalArgumentException("Could not place all route checkpoints.");
        }
        return List.copyOf(samples);
    }

    private static Coordinate coordinate(JsonNode coordinates) {
        if (coordinates == null || !coordinates.isArray() || coordinates.size() < 2
                || !coordinates.get(0).isNumber() || !coordinates.get(1).isNumber()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                    "OpenRouteService returned invalid route coordinates.");
        }
        return new Coordinate(coordinates.get(0).asDouble(), coordinates.get(1).asDouble());
    }

    private static double distance(Coordinate first, Coordinate second) {
        double latitudeDelta = Math.toRadians(second.latitude() - first.latitude());
        double longitudeDelta = Math.toRadians(second.longitude() - first.longitude());
        double haversine = Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2)
                + Math.cos(Math.toRadians(first.latitude())) * Math.cos(Math.toRadians(second.latitude()))
                * Math.sin(longitudeDelta / 2) * Math.sin(longitudeDelta / 2);
        return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asText("").trim();
    }

    private static String normalize(String value) {
        return value.trim().toLowerCase(java.util.Locale.ROOT);
    }

    record Coordinate(double longitude, double latitude) {
    }
}
