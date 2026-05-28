package com.esprit.connect.monitoring.entity;

import jakarta.persistence.*;

import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "mentor_profiles")
public class MentorProfile extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private Company company;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "industry_id", nullable = false)
    private Industry industry;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "job_function_id", nullable = false)
    private JobFunction jobFunction;

    @Column(nullable = false, length = 160)
    private String jobTitle;

    @Column(length = 2000)
    private String biography;

    @Column(length = 160)
    private String fieldOfStudy;

    @Column(length = 160)
    private String degree;

    @Column(length = 40)
    private String graduationYear;

    @Column(length = 240)
    private String institutionProgram;

    @Column(length = 160)
    private String otherEducationDegree;

    @Column(length = 40)
    private String otherEducationGraduationYear;

    @Column(length = 40)
    private String phone;

    @Column(length = 300)
    private String address;

    private Double latitude;
    private Double longitude;

    @Column(nullable = false)
    private boolean available = true;

    @Column(nullable = false)
    private Integer matchPercentage = 42;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "mentor_profile_skills", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "skill", length = 120)
    private Set<String> skills = new LinkedHashSet<>();

    @OneToMany(mappedBy = "mentorProfile", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Set<MentorshipRequest> requests = new HashSet<>();

    @OneToMany(mappedBy = "mentorProfile", cascade = CascadeType.REMOVE, orphanRemoval = true)
    private Set<MentorshipRelationship> relationships = new HashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getUser() { return user; }
    public void setUser(AppUser user) { this.user = user; }
    public Company getCompany() { return company; }
    public void setCompany(Company company) { this.company = company; }
    public Industry getIndustry() { return industry; }
    public void setIndustry(Industry industry) { this.industry = industry; }
    public JobFunction getJobFunction() { return jobFunction; }
    public void setJobFunction(JobFunction jobFunction) { this.jobFunction = jobFunction; }
    public String getJobTitle() { return jobTitle; }
    public void setJobTitle(String jobTitle) { this.jobTitle = jobTitle; }
    public String getBiography() { return biography; }
    public void setBiography(String biography) { this.biography = biography; }
    public String getFieldOfStudy() { return fieldOfStudy; }
    public void setFieldOfStudy(String fieldOfStudy) { this.fieldOfStudy = fieldOfStudy; }
    public String getDegree() { return degree; }
    public void setDegree(String degree) { this.degree = degree; }
    public String getGraduationYear() { return graduationYear; }
    public void setGraduationYear(String graduationYear) { this.graduationYear = graduationYear; }
    public String getInstitutionProgram() { return institutionProgram; }
    public void setInstitutionProgram(String institutionProgram) { this.institutionProgram = institutionProgram; }
    public String getOtherEducationDegree() { return otherEducationDegree; }
    public void setOtherEducationDegree(String otherEducationDegree) { this.otherEducationDegree = otherEducationDegree; }
    public String getOtherEducationGraduationYear() { return otherEducationGraduationYear; }
    public void setOtherEducationGraduationYear(String otherEducationGraduationYear) { this.otherEducationGraduationYear = otherEducationGraduationYear; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public boolean isAvailable() { return available; }
    public void setAvailable(boolean available) { this.available = available; }
    public Integer getMatchPercentage() { return matchPercentage; }
    public void setMatchPercentage(Integer matchPercentage) { this.matchPercentage = matchPercentage; }
    public Set<String> getSkills() { return skills; }
    public void setSkills(Set<String> skills) { this.skills = skills; }
    public Set<MentorshipRequest> getRequests() { return requests; }
    public void setRequests(Set<MentorshipRequest> requests) { this.requests = requests; }
    public Set<MentorshipRelationship> getRelationships() { return relationships; }
    public void setRelationships(Set<MentorshipRelationship> relationships) { this.relationships = relationships; }
}
