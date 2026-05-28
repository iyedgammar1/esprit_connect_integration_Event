package com.esprit.social.controller;

import com.esprit.social.dto.request.CreateStoryRequest;
import com.esprit.social.dto.response.StoryResponse;
import com.esprit.social.security.SecurityUtils;
import com.esprit.social.service.StoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stories")
@RequiredArgsConstructor
public class StoryController {

    private final StoryService storyService;

    @GetMapping
    public List<StoryResponse> getActiveStories() {
        return storyService.getActiveStories();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StoryResponse createStory(@RequestBody CreateStoryRequest req) {
        return storyService.createStory(SecurityUtils.getCurrentUserId(), req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteStory(@PathVariable Long id) {
        storyService.deleteStory(SecurityUtils.getCurrentUserId(), id);
    }
}
