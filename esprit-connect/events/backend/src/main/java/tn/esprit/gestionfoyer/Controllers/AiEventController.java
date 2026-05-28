package tn.esprit.gestionfoyer.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import tn.esprit.gestionfoyer.DTOs.AiEventRequest;
import tn.esprit.gestionfoyer.DTOs.AiImageRequest;
import tn.esprit.gestionfoyer.DTOs.AiImageResponse;
import tn.esprit.gestionfoyer.DTOs.AiTextResponse;
import tn.esprit.gestionfoyer.Services.AiEventService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/ai/events")
public class AiEventController {

    private final AiEventService aiEventService;

    @PostMapping("/generate-description")
    public AiTextResponse generateDescription(@RequestBody AiEventRequest request) {
        return new AiTextResponse(aiEventService.generateDescription(request), null);
    }

    @PostMapping("/improve-description")
    public AiTextResponse improveDescription(@RequestBody AiEventRequest request) {
        return new AiTextResponse(aiEventService.improveDescription(request), null);
    }

    @PostMapping("/generate-tags")
    public AiTextResponse generateTags(@RequestBody AiEventRequest request) {
        List<String> tags = aiEventService.generateTags(request);
        return new AiTextResponse(String.join(", ", tags), tags);
    }

    @PostMapping("/generate-image")
    public AiImageResponse generateImage(@RequestBody AiImageRequest request) {
        return aiEventService.generateEventImage(request);
    }
}
