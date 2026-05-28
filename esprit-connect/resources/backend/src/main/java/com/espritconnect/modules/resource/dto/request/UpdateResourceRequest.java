package com.espritconnect.modules.resource.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateResourceRequest {

    @NotBlank
    @Size(min = 3, max = 255)
    private String title;

    @NotBlank
    @Size(min = 3)
    private String description;

    @Size(max = 1000)
    private String documentUrl;

    private String coverImageUrl;

    private Integer itemCount;
}
