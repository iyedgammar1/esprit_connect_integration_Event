package com.esprit.social.dto.request;

import com.esprit.social.entity.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank
    @Size(min = 2, max = 100)
    private String fullName;

    @NotBlank @Email
    private String email;

    @NotBlank
    @Size(min = 8, message = "Le mot de passe doit avoir au moins 8 caractères")
    private String password;

    private User.Role role = User.Role.STUDENT;
}
