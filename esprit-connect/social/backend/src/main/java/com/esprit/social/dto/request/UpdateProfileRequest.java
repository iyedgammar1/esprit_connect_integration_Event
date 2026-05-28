package com.esprit.social.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateProfileRequest {
    @Size(min = 2, max = 100)
    private String fullName;

    private String currentPassword;

    @Size(min = 8, max = 100)
    private String newPassword;
}
