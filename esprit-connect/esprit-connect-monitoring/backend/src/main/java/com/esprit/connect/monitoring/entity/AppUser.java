package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.UserRole;
import com.esprit.connect.monitoring.enums.PresenceStatus;
import jakarta.persistence.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "users")
public class AppUser extends BaseEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String firstName;

    @Column(nullable = false, length = 80)
    private String lastName;

    @Column(nullable = false, length = 100)
    private String fullName;

    @Column(nullable = false, unique = true, length = 140)
    private String email;

    @Column(nullable = false)
    private String password = "__SSO__";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private UserRole role = UserRole.STUDENT;

    @Column(nullable = false, length = 20)
    private String provider = "auth";

    @Column(nullable = false, length = 32)
    private String status = "ACTIVE";

    @Column(nullable = false)
    private Boolean emailVerified = true;

    @Column(nullable = false, length = 30)
    private String visibility = "PRIVATE";

    @Column(length = 500)
    private String avatarUrl;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PresenceStatus presenceStatus = PresenceStatus.OFFLINE;

    @Column(length = 120)
    private String locationCity;

    @Column(length = 120)
    private String locationCountry;

    @Column(length = 120)
    private String locationLabel;

    @Column(length = 500)
    private String locationAddress;

    private Double locationLatitude;

    private Double locationLongitude;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private MentorProfile mentorProfile;

    @OneToOne(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private MentoringSettings mentoringSettings;

    @OneToMany(mappedBy = "requester", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Set<MentorshipRequest> sentRequests = new HashSet<>();

    @OneToMany(mappedBy = "mentee", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Set<MentorshipRelationship> relationshipsAsMentee = new HashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }
    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public UserRole getRole() { return role; }
    public void setRole(UserRole role) { this.role = role; }
    public String getProvider() { return provider; }
    public void setProvider(String provider) { this.provider = provider; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Boolean getEmailVerified() { return emailVerified; }
    public void setEmailVerified(Boolean emailVerified) { this.emailVerified = emailVerified; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public PresenceStatus getPresenceStatus() { return presenceStatus; }
    public void setPresenceStatus(PresenceStatus presenceStatus) { this.presenceStatus = presenceStatus; }
    public String getLocationCity() { return locationCity; }
    public void setLocationCity(String locationCity) { this.locationCity = locationCity; }
    public String getLocationCountry() { return locationCountry; }
    public void setLocationCountry(String locationCountry) { this.locationCountry = locationCountry; }
    public String getLocationLabel() { return locationLabel; }
    public void setLocationLabel(String locationLabel) { this.locationLabel = locationLabel; }
    public String getLocationAddress() { return locationAddress; }
    public void setLocationAddress(String locationAddress) { this.locationAddress = locationAddress; }
    public Double getLocationLatitude() { return locationLatitude; }
    public void setLocationLatitude(Double locationLatitude) { this.locationLatitude = locationLatitude; }
    public Double getLocationLongitude() { return locationLongitude; }
    public void setLocationLongitude(Double locationLongitude) { this.locationLongitude = locationLongitude; }
    public MentorProfile getMentorProfile() { return mentorProfile; }
    public void setMentorProfile(MentorProfile mentorProfile) { this.mentorProfile = mentorProfile; }
    public MentoringSettings getMentoringSettings() { return mentoringSettings; }
    public void setMentoringSettings(MentoringSettings mentoringSettings) { this.mentoringSettings = mentoringSettings; }
    public Set<MentorshipRequest> getSentRequests() { return sentRequests; }
    public void setSentRequests(Set<MentorshipRequest> sentRequests) { this.sentRequests = sentRequests; }
    public Set<MentorshipRelationship> getRelationshipsAsMentee() { return relationshipsAsMentee; }
    public void setRelationshipsAsMentee(Set<MentorshipRelationship> relationshipsAsMentee) { this.relationshipsAsMentee = relationshipsAsMentee; }

    public String getFullName() {
        if (fullName != null && !fullName.isBlank()) {
            return fullName;
        }
        return ((firstName == null ? "" : firstName) + " " + (lastName == null ? "" : lastName)).trim();
    }

    @PrePersist
    @PreUpdate
    private void prepareForSave() {
        if (firstName == null || firstName.isBlank()) {
            firstName = "User";
        }
        if (lastName == null) {
            lastName = "";
        }
        if (fullName == null || fullName.isBlank()) {
            fullName = (firstName + " " + lastName).trim();
        }
        if (password == null || password.isBlank()) {
            password = "__SSO__";
        }
        if (provider == null || provider.isBlank()) {
            provider = "auth";
        }
        if (status == null || status.isBlank()) {
            status = "ACTIVE";
        }
        if (emailVerified == null) {
            emailVerified = true;
        }
        if (visibility == null || visibility.isBlank()) {
            visibility = "PRIVATE";
        }
    }
}
