package tn.esprit.connect.registration;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.connect.auth.dto.RegisterRequest;
import tn.esprit.connect.common.dto.PageResponse;
import tn.esprit.connect.mail.MailNotificationService;
import tn.esprit.connect.security.JwtService;
import tn.esprit.connect.user.*;
import tn.esprit.connect.user.dto.PendingRegistrationsResponse;
import tn.esprit.connect.user.dto.UserResponse;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class RegistrationRequestService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationRequestService.class);
    private static final int MAX_AVATAR_LENGTH = 600_000;

    private final RegistrationRequestRepository requestRepository;
    private final UserRepository userRepository;
    private final MailNotificationService mailService;
    private final JwtService jwtService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public RegistrationRequestService(RegistrationRequestRepository requestRepository,
                                      UserRepository userRepository,
                                      MailNotificationService mailService,
                                      JwtService jwtService) {
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.mailService = mailService;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse submit(RegisterRequest request, RoleName role, String encodedPassword) {
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cet e-mail est déjà utilisé.");
        }
        if (requestRepository.existsByEmailIgnoreCaseAndStatus(email, RegistrationRequestStatus.PENDING)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Une demande d'inscription est déjà en attente pour cet e-mail.");
        }

        if (role == RoleName.STUDENT) {
            if (request.institution() == null || !InstitutionCatalog.isValid(request.institution())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Veuillez sélectionner une institution / programme valide.");
            }
        }

        validateAvatar(request.avatarUrl());

        RegistrationRequestEntity entity = new RegistrationRequestEntity();
        entity.setEmail(email);
        entity.setPasswordHash(encodedPassword);
        entity.setLinkedInProviderId(trimOrNull(request.linkedInProviderId()));
        entity.setPromo(trimOrNull(request.promo()));
        entity.setFirstName(request.firstName().trim());
        entity.setLastName(request.lastName().trim());
        entity.setRole(role);
        entity.setStatus(RegistrationRequestStatus.PENDING);
        entity.setAvatarUrl(request.avatarUrl());
        entity.setStudentId(trimOrNull(request.studentId()));
        entity.setDateOfBirth(trimOrNull(request.dateOfBirth()));
        entity.setFieldOfStudy(trimOrNull(request.fieldOfStudy()));
        entity.setInstitution(trimOrNull(request.institution()));
        entity.setAdditionalDegrees(trimOrNull(request.additionalDegrees()));
        entity.setLocation(trimOrNull(request.location()));
        entity.setWillingHelp(trimOrNull(request.willingHelp()));
        entity.setSeekingHelp(trimOrNull(request.seekingHelp()));

        UserResponse saved = UserResponse.fromPendingRequest(requestRepository.save(entity));
        sendVerificationEmail(email, entity.getFirstName(), role);
        return saved;
    }

    private void sendVerificationEmail(String email, String firstName, RoleName role) {
        try {
            String token = jwtService.generateEmailVerificationToken(email);
            String link = frontendUrl + "/register?continueToken=" + token;
            boolean sent = mailService.sendRegistrationVerification(email, firstName, link);
            if (!sent) {
                log.info("[DEV] Verification link for {}: {}", email, link);
            }
        } catch (Exception ex) {
            log.warn("Could not send registration verification email to {}: {}", email, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<UserResponse> listPending(int page, int size) {
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<RegistrationRequestEntity> result = requestRepository.findByStatus(
                RegistrationRequestStatus.PENDING, pageable);
        List<UserResponse> content = result.getContent().stream()
                .map(UserResponse::fromPendingRequest)
                .toList();
        return new PageResponse<>(
                content,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isLast(),
                result.isFirst()
        );
    }

    @Transactional(readOnly = true)
    public UserResponse getPendingById(long id) {
        return requestRepository.findById(id)
                .filter(r -> r.getStatus() == RegistrationRequestStatus.PENDING)
                .map(UserResponse::fromPendingRequest)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Demande d'inscription introuvable ou déjà traitée."));
    }

    @Transactional(readOnly = true)
    public PendingRegistrationsResponse pendingSummary() {
        Page<RegistrationRequestEntity> page = requestRepository.findByStatus(
                RegistrationRequestStatus.PENDING,
                PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt")));
        List<UserResponse> recent = page.getContent().stream()
                .map(UserResponse::fromPendingRequest)
                .toList();
        long count = requestRepository.countByStatus(RegistrationRequestStatus.PENDING);
        return new PendingRegistrationsResponse(count, recent);
    }

    @Transactional(readOnly = true)
    public long countPending() {
        return requestRepository.countByStatus(RegistrationRequestStatus.PENDING);
    }

    @Transactional
    public UserResponse approve(long id) {
        RegistrationRequestEntity request = requestRepository.findByIdAndStatus(id, RegistrationRequestStatus.PENDING)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Seules les demandes en attente peuvent être approuvées."));

        String email = request.getEmail();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Un compte existe déjà pour cet e-mail.");
        }

        UserEntity user = new UserEntity();
        user.setEmail(email);
        user.setPasswordHash(request.getPasswordHash());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setRole(request.getRole());
        user.setStatus(AccountStatus.ACTIVE);
        user.setEmailVerified(true);
        if (request.getLinkedInProviderId() != null) {
            user.setProvider("linkedin");
            user.setProviderId(request.getLinkedInProviderId());
        } else {
            user.setProvider("local");
        }
        user.setAvatarUrl(request.getAvatarUrl());
        user.setStudentId(request.getStudentId());
        user.setDateOfBirth(request.getDateOfBirth());
        user.setFieldOfStudy(request.getFieldOfStudy());
        user.setInstitution(request.getInstitution());
        user.setPromo(request.getPromo());
        user.setAdditionalDegrees(request.getAdditionalDegrees());
        user.setLocation(request.getLocation());
        user.setWillingHelp(request.getWillingHelp());
        user.setSeekingHelp(request.getSeekingHelp());

        UserEntity saved = userRepository.save(user);

        request.setStatus(RegistrationRequestStatus.REJECTED);
        request.setReviewedAt(Instant.now());
        requestRepository.delete(request);

        return UserResponse.from(saved);
    }

    @Transactional
    public UserResponse reject(long id) {
        RegistrationRequestEntity request = requestRepository.findByIdAndStatus(id, RegistrationRequestStatus.PENDING)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Seules les demandes en attente peuvent être refusées."));

        UserResponse response = UserResponse.fromPendingRequest(request);
        requestRepository.delete(request);
        return response;
    }

    private static String trimOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static void validateAvatar(String avatarUrl) {
        if (avatarUrl == null || avatarUrl.isBlank()) {
            return;
        }
        // Accept remote HTTPS URLs (e.g. LinkedIn profile photos)
        if (avatarUrl.startsWith("https://")) {
            return;
        }
        if (avatarUrl.length() > MAX_AVATAR_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Photo de profil trop volumineuse.");
        }
        if (!avatarUrl.startsWith("data:image/")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Format de photo invalide.");
        }
    }
}
