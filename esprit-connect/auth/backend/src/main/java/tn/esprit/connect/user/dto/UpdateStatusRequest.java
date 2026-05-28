package tn.esprit.connect.user.dto;

import jakarta.validation.constraints.NotBlank;
import tn.esprit.connect.user.AccountStatus;

public record UpdateStatusRequest(@NotBlank String status) {
    public AccountStatus statusEnum() {
        return AccountStatus.valueOf(status);
    }
}
