package com.esprit.connect.monitoring.entity;

import com.esprit.connect.monitoring.enums.HelpOption;
import com.esprit.connect.monitoring.enums.MentoringGoal;
import jakarta.persistence.*;

import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "mentoring_settings")
public class MentoringSettings extends TraceableEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private AppUser user;

    @Column(nullable = false)
    private Integer maxMentees = 1;

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentoring_settings_offer_help", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "option_name", length = 80)
    private Set<HelpOption> offerHelpOptions = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentoring_settings_seek_help", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "option_name", length = 80)
    private Set<HelpOption> seekHelpOptions = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentoring_settings_offer_mentoring", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "goal_name", length = 80)
    private Set<MentoringGoal> offerMentoringGoals = new LinkedHashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "mentoring_settings_seek_mentoring", joinColumns = @JoinColumn(name = "settings_id"))
    @Column(name = "goal_name", length = 80)
    private Set<MentoringGoal> seekMentoringGoals = new LinkedHashSet<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public AppUser getUser() { return user; }
    public void setUser(AppUser user) { this.user = user; }
    public Integer getMaxMentees() { return maxMentees; }
    public void setMaxMentees(Integer maxMentees) { this.maxMentees = maxMentees; }
    public Set<HelpOption> getOfferHelpOptions() { return offerHelpOptions; }
    public void setOfferHelpOptions(Set<HelpOption> offerHelpOptions) { this.offerHelpOptions = offerHelpOptions; }
    public Set<HelpOption> getSeekHelpOptions() { return seekHelpOptions; }
    public void setSeekHelpOptions(Set<HelpOption> seekHelpOptions) { this.seekHelpOptions = seekHelpOptions; }
    public Set<MentoringGoal> getOfferMentoringGoals() { return offerMentoringGoals; }
    public void setOfferMentoringGoals(Set<MentoringGoal> offerMentoringGoals) { this.offerMentoringGoals = offerMentoringGoals; }
    public Set<MentoringGoal> getSeekMentoringGoals() { return seekMentoringGoals; }
    public void setSeekMentoringGoals(Set<MentoringGoal> seekMentoringGoals) { this.seekMentoringGoals = seekMentoringGoals; }
}
