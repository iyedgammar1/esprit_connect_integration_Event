package com.esprit.connect.monitoring.controller;

import com.esprit.connect.monitoring.common.dto.ApiResponse;
import com.esprit.connect.monitoring.dto.GeocodingResultResponse;
import com.esprit.connect.monitoring.dto.MapLocationClusterResponse;
import com.esprit.connect.monitoring.dto.MentorMapItemResponse;
import com.esprit.connect.monitoring.service.GeocodingService;
import com.esprit.connect.monitoring.service.MentorLocationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/locations")
public class MentorLocationController {
    private final MentorLocationService mentorLocationService;
    private final GeocodingService geocodingService;

    public MentorLocationController(MentorLocationService mentorLocationService, GeocodingService geocodingService) {
        this.mentorLocationService = mentorLocationService;
        this.geocodingService = geocodingService;
    }

    @GetMapping("/geocode")
    public ResponseEntity<ApiResponse<List<GeocodingResultResponse>>> geocode(@RequestParam String q) {
        return ResponseEntity.ok(ApiResponse.ok("Resultats de geocodage recuperes avec succes", geocodingService.search(q)));
    }

    @GetMapping("/map-clusters")
    public ResponseEntity<ApiResponse<List<MapLocationClusterResponse>>> mapClusters(
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) Double radiusKm) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Clusters de mentors recuperes avec succes",
                mentorLocationService.findMapClusters(latitude, longitude, radiusKm)));
    }

    @GetMapping("/mentors")
    public ResponseEntity<ApiResponse<List<MentorMapItemResponse>>> mentorsNear(
            @RequestParam Double latitude,
            @RequestParam Double longitude,
            @RequestParam(required = false) Double radiusKm) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Mentors proches recuperes avec succes",
                mentorLocationService.findMentorsNear(latitude, longitude, radiusKm)));
    }
}
