package tn.esprit.connect.location;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.connect.location.dto.LocationSuggestionDto;

import java.util.List;

@RestController
@RequestMapping("/locations")
public class LocationController {

    private final LocationSuggestService locationSuggestService;

    public LocationController(LocationSuggestService locationSuggestService) {
        this.locationSuggestService = locationSuggestService;
    }

    @GetMapping("/suggest")
    public List<LocationSuggestionDto> suggest(
            @RequestParam String q,
            @RequestParam(required = false) Integer limit) {
        return locationSuggestService.suggest(q, limit);
    }
}
