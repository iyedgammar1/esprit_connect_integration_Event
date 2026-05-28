package tn.esprit.connect.user;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users", indexes = @Index(columnList = "email", unique = true))
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 180)
    private String email;

    @Column(name = "password_hash", length = 120)
    private String passwordHash;

    @Column(nullable = false, length = 20)
    private String provider = "local";

    @Column(length = 100)
    private String providerId;

    @Column(nullable = false, length = 80)
    private String firstName;

    @Column(nullable = false, length = 80)
    private String lastName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private RoleName role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private AccountStatus status;

    @Column(nullable = false)
    private boolean emailVerified;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String avatarUrl;

    private String studentId;
    private String dateOfBirth;
    private String fieldOfStudy;
    private String institution;

    @Column(columnDefinition = "TEXT")
    private String additionalDegrees;
    private String location;

    @Column(columnDefinition = "TEXT")
    private String willingHelp;

    @Column(columnDefinition = "TEXT")
    private String seekingHelp;

    @Column(length = 80)
    private String promo;

    @Column(columnDefinition = "TEXT")
    private String skills;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(length = 30, nullable = false)
    private String visibility = "PRIVATE";

    @Column(length = 255)
    private String linkedinUrl;

    @Column(length = 255)
    private String cvUrl;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant lastLogin;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (provider == null || provider.isBlank()) {
            provider = "local";
        }
        if (visibility == null || visibility.isBlank()) {
            visibility = "PRIVATE";
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getProviderId() { return providerId; }
    public void setProviderId(String providerId) { this.providerId = providerId; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public RoleName getRole() { return role; }
    public void setRole(RoleName role) { this.role = role; }
    public AccountStatus getStatus() { return status; }
    public void setStatus(AccountStatus status) { this.status = status; }
    public boolean isEmailVerified() { return emailVerified; }
    public void setEmailVerified(boolean emailVerified) { this.emailVerified = emailVerified; }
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
    public String getPromo() { return promo; }
    public void setPromo(String promo) { this.promo = promo; }
    public String getSkills() { return skills; }
    public void setSkills(String skills) { this.skills = skills; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
    public String getLinkedinUrl() { return linkedinUrl; }
    public void setLinkedinUrl(String linkedinUrl) { this.linkedinUrl = linkedinUrl; }
    public String getCvUrl() { return cvUrl; }
    public void setCvUrl(String cvUrl) { this.cvUrl = cvUrl; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getLastLogin() { return lastLogin; }
    public void setLastLogin(Instant lastLogin) { this.lastLogin = lastLogin; }
}
