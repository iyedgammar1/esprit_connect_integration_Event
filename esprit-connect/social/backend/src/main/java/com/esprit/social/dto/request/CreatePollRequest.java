package com.esprit.social.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class CreatePollRequest {

    @NotBlank
    @Size(max = 300)
    private String question;

    @NotEmpty
    @Size(min = 2, max = 6)
    private List<@NotBlank @Size(max = 200) String> options;

    private LocalDateTime expiresAt;
}
