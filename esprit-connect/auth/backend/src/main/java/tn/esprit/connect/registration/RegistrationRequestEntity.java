package tn.esprit.connect.registration;

import jakarta.persistence.*;
import tn.esprit.connect.user.RoleName;

import java.time.Instant;

@Entity
@Table(name = "registration_requests", indexes = {
        @Index(columnList = "email", unique = true),
        @Index(columnList = "status")
})
public class RegistrationRequestEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "password_hash", length = 120)
    private String passwordHash;

    @Column(name = "linkedin_provider_id", length = 120)
    private String linkedInProviderId;

    @Column(nullable = false, length = 80)
    private String firstName;

    @Column(nullable = false, length = 80)
    private String lastName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private RoleName role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private RegistrationRequestStatus status = RegistrationRequestStatus.PENDING;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String avatarUrl;

    private String studentId;
    private String dateOfBirth;
    private String fieldOfStudy;
    private String institution;

    @Column(length = 80)
    private String promo;

    @Column(columnDefinition = "TEXT")
    private String additionalDegrees;

    private String location;

    @Column(columnDefinition = "TEXT")
    private String willingHelp;

    @Column(columnDefinition = "TEXT")
    private String seekingHelp;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant reviewedAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (status == null) {
            status = RegistrationRequestStatus.PENDING;
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getLinkedInProviderId() { return linkedInProviderId; }
    public void setLinkedInProviderId(String linkedInProviderId) { this.linkedInProviderId = linkedInProviderId; }
    public String getPromo() { return promo; }
    public void setPromo(String promo) { this.promo = promo; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public RoleName getRole() { return role; }
    public void setRole(RoleName role) { this.role = role; }
    public RegistrationRequestStatus getStatus() { return status; }
    public void setStatus(RegistrationRequestStatus status) { this.status = status; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getStudentId() { return studentId; }
    public void setStudentId(String studentId) { this.studentId = studentId; }
    public String getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(String dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getFieldOfStudy() { return fieldOfStudy; }
    public void setFieldOfStudy(String fieldOfStudy) { this.fieldOfStudy = fieldOfStudy; }
    public String getInstitution() { return institution; }
    public void setInstitution(String institution) { this.institution = institution; }
    public String getAdditionalDegrees() { return additionalDegrees; }
    public void setAdditionalDegrees(String additionalDegrees) { this.additionalDegrees = additionalDegrees; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getWillingHelp() { return willingHelp; }
    public void setWillingHelp(String willingHelp) { this.willingHelp = willingHelp; }
    public String getSeekingHelp() { return seekingHelp; }
    public void setSeekingHelp(String seekingHelp) { this.seekingHelp = seekingHelp; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
}
