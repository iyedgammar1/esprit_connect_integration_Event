package tn.esprit.connect.registration;

import org.springframework.web.bind.annotation.*;
import tn.esprit.connect.common.dto.PageResponse;
import tn.esprit.connect.user.dto.UserResponse;

@RestController
@RequestMapping("/registration-requests")
public class RegistrationRequestAdminController {

    private final RegistrationRequestService registrationRequestService;

    public RegistrationRequestAdminController(RegistrationRequestService registrationRequestService) {
        this.registrationRequestService = registrationRequestService;
    }

    @GetMapping
    public PageResponse<UserResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return registrationRequestService.listPending(page, size);
    }

    @GetMapping("/{id}")
    public UserResponse getById(@PathVariable long id) {
        return registrationRequestService.getPendingById(id);
    }

    @PostMapping("/{id}/approve")
    public UserResponse approve(@PathVariable long id) {
        return registrationRequestService.approve(id);
    }

    @PostMapping("/{id}/reject")
    public UserResponse reject(@PathVariable long id) {
        return registrationRequestService.reject(id);
    }
}
