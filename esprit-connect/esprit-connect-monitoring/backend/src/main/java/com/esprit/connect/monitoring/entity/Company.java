package com.esprit.connect.monitoring.entity;

import jakarta.persistence.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "companies")
public class Company extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 180)
    private String name;

    @Column(length = 600)
    private String description;

    @Column(length = 500)
    private String logoUrl;

    @OneToMany(mappedBy = "company")
    private Set<MentorProfile> mentorProfiles = new HashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }
    public Set<MentorProfile> getMentorProfiles() { return mentorProfiles; }
    public void setMentorProfiles(Set<MentorProfile> mentorProfiles) { this.mentorProfiles = mentorProfiles; }
}
