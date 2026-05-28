package tn.esprit.connect.user;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.connect.common.dto.PageResponse;
import tn.esprit.connect.user.dto.PendingRegistrationsResponse;
import tn.esprit.connect.user.dto.RegistrationStatsResponse;
import tn.esprit.connect.user.dto.UpdateStatusRequest;
import tn.esprit.connect.user.dto.UserResponse;

import java.util.Map;

@RestController
@RequestMapping("/users")
public class UserAdminController {

    private final UserService userService;

    public UserAdminController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/stats")
    public RegistrationStatsResponse stats() {
        return userService.stats();
    }

    @GetMapping("/pending-registrations")
    public PendingRegistrationsResponse pendingRegistrations() {
        return userService.pendingRegistrations();
    }

    @GetMapping
    public PageResponse<UserResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) AccountStatus status
    ) {
        return userService.list(page, size, status);
    }

    @GetMapping("/{id}")
    public UserResponse getById(@PathVariable long id) {
        return userService.getById(id);
    }

    @PatchMapping("/{id}/status")
    public UserResponse updateStatus(@PathVariable long id, @Valid @RequestBody UpdateStatusRequest body) {
        return userService.updateStatus(id, body.statusEnum());
    }

    @PostMapping("/{id}/approve")
    public UserResponse approve(@PathVariable long id) {
        return userService.approveLegacyUser(id);
    }

    @PostMapping("/{id}/reject")
    public UserResponse reject(@PathVariable long id) {
        return userService.rejectLegacyUser(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable long id) {
        userService.delete(id);
        return ResponseEntity.ok(Map.of("message", "Utilisateur supprimé."));
    }
}
