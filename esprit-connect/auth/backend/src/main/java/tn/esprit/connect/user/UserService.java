package tn.esprit.connect.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.auth.dto.RegisterRequest;
import tn.esprit.connect.common.dto.PageResponse;
import tn.esprit.connect.linkedin.oauth.dto.LinkedInUserInfo;
import tn.esprit.connect.registration.PrehashedPasswordStore;
import tn.esprit.connect.registration.RegistrationRequestService;
import tn.esprit.connect.user.dto.PendingRegistrationsResponse;
import tn.esprit.connect.user.dto.RegistrationStatsResponse;
import tn.esprit.connect.user.dto.UserResponse;
import tn.esprit.connect.verification.StudentCardVerificationType;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RegistrationRequestService registrationRequestService;
    private final PrehashedPasswordStore prehashedPasswordStore;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       RegistrationRequestService registrationRequestService,
                       PrehashedPasswordStore prehashedPasswordStore) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.registrationRequestService = registrationRequestService;
        this.prehashedPasswordStore = prehashedPasswordStore;
    }

    /**
     * Inscription : enregistre une demande en attente (table registration_requests).
     * Accepts either a plain password, a pre-hashed password reference (alumni email flow),
     * or a LinkedIn provider ID.
     */
    @Transactional
    public UserResponse register(RegisterRequest request, RoleName resolvedRole) {
        boolean hasPassword   = request.password() != null && !request.password().isBlank();
        boolean hasPasswordRef = request.passwordRef() != null && !request.passwordRef().isBlank();
        boolean hasLinkedIn   = request.linkedInProviderId() != null && !request.linkedInProviderId().isBlank();

        if (!hasPassword && !hasPasswordRef && !hasLinkedIn) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Un mot de passe ou une connexion LinkedIn est requis.");
        }

        String encodedPassword;
        if (hasPasswordRef) {
            encodedPassword = prehashedPasswordStore.consume(request.passwordRef());
            if (encodedPassword == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Session expirée. Veuillez recommencer l'inscription.");
            }
        } else if (hasPassword) {
            encodedPassword = passwordEncoder.encode(request.password());
        } else {
            encodedPassword = null;
        }

        return registrationRequestService.submit(request, resolvedRole, encodedPassword);
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> list(int page, int size, AccountStatus status) {
        if (status == AccountStatus.PENDING_ADMIN_REVIEW) {
            return registrationRequestService.listPending(page, size);
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<UserEntity> result = status == null
                ? userRepository.findAll(pageable)
                : userRepository.findByStatus(status, pageable);
        return toPageResponse(result);
    }

    @Transactional(readOnly = true)
    public UserResponse getById(long id) {
        return UserResponse.from(findEntity(id));
    }

    @Transactional
    public UserResponse updateStatus(long id, AccountStatus status) {
        UserEntity user = findEntity(id);
        user.setStatus(status);
        if (status == AccountStatus.ACTIVE) {
            user.setEmailVerified(true);
        }
        return UserResponse.from(userRepository.save(user));
    }

    /** Approbation d'un ancien compte encore en PENDING_ADMIN_REVIEW dans users (legacy). */
    @Transactional
    public UserResponse approveLegacyUser(long id) {
        UserEntity user = findEntity(id);
        if (user.getStatus() != AccountStatus.PENDING_ADMIN_REVIEW) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Utilisez /registration-requests/{id}/approve pour les nouvelles demandes.");
        }
        user.setStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(true);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public UserResponse rejectLegacyUser(long id) {
        UserEntity user = findEntity(id);
        if (user.getStatus() != AccountStatus.PENDING_ADMIN_REVIEW) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Utilisez /registration-requests/{id}/reject pour les nouvelles demandes.");
        }
        user.setStatus(AccountStatus.REJECTED);
        return UserResponse.from(userRepository.save(user));
    }

    @Transactional
    public void delete(long id) {
        userRepository.delete(findEntity(id));
    }

    @Transactional(readOnly = true)
    public RegistrationStatsResponse stats() {
        long total = userRepository.count();
        Map<String, Long> byStatus = new HashMap<>();
        for (Object[] row : userRepository.countByStatusGrouped()) {
            byStatus.put(row[0].toString(), (Long) row[1]);
        }
        Map<String, Long> byRole = new HashMap<>();
        for (Object[] row : userRepository.countByRole()) {
            byRole.put(row[0].toString(), (Long) row[1]);
        }
        long pending = registrationRequestService.countPending();
        byStatus.merge("PENDING_ADMIN_REVIEW", pending, Long::sum);
        return new RegistrationStatsResponse(total, byStatus, byRole, pending);
    }

    @Transactional(readOnly = true)
    public PendingRegistrationsResponse pendingRegistrations() {
        return registrationRequestService.pendingSummary();
    }

    @Transactional
    public UserEntity findOrCreateFromLinkedIn(LinkedInUserInfo info) {
        return userRepository.findByProviderId(info.sub())
                .orElseGet(() -> userRepository.findByEmailIgnoreCase(info.email())
                        .map(existing -> {
                            existing.setProvider("linkedin");
                            existing.setProviderId(info.sub());
                            if (info.picture() != null && existing.getAvatarUrl() == null) {
                                existing.setAvatarUrl(info.picture());
                            }
                            return userRepository.save(existing);
                        })
                        .orElseGet(() -> {
                            UserEntity user = new UserEntity();
                            user.setEmail(info.email().trim().toLowerCase());
                            user.setFirstName(info.givenName() != null ? info.givenName() : "");
                            user.setLastName(info.familyName() != null ? info.familyName() : "");
                            user.setProvider("linkedin");
                            user.setProviderId(info.sub());
                            user.setRole(RoleName.STUDENT);
                            user.setStatus(AccountStatus.ACTIVE);
                            user.setEmailVerified(Boolean.TRUE.equals(info.emailVerified()));
                            user.setAvatarUrl(info.picture());
                            return userRepository.save(user);
                        }));
    }

    public RoleName resolveRole(RegisterRequest request, StudentCardVerificationType cardType) {
        if (cardType == StudentCardVerificationType.alumni) {
            return RoleName.ALUMNI;
        }
        return RoleName.valueOf(request.role().toUpperCase());
    }

    private UserEntity findEntity(long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable."));
    }

    private PageResponse<UserResponse> toPageResponse(Page<UserEntity> page) {
        List<UserResponse> content = page.getContent().stream().map(UserResponse::from).toList();
        return new PageResponse<>(
                content,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages(),
                page.isLast(),
                page.isFirst()
        );
    }
}
