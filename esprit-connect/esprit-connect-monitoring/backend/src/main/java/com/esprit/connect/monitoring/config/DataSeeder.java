package com.esprit.connect.monitoring.config;

import com.esprit.connect.monitoring.entity.*;
import com.esprit.connect.monitoring.enums.*;
import com.esprit.connect.monitoring.repository.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Configuration
@ConditionalOnProperty(prefix = "monitoring.seed", name = "enabled", havingValue = "true")
public class DataSeeder {

    @Bean
    @Order(1)
    CommandLineRunner seedMonitoringData(AppUserRepository userRepository,
                                         CompanyRepository companyRepository,
                                         IndustryRepository industryRepository,
                                         JobFunctionRepository jobFunctionRepository,
                                         MentorProfileRepository mentorProfileRepository,
                                         MentoringSettingsRepository settingsRepository,
                                         TransactionTemplate transactionTemplate) {
        return args -> transactionTemplate.executeWithoutResult(status -> {
            if (userRepository.count() > 0) {
                return;
            }

            AppUser admin = user("Admin", "Esprit", "admin@esprit.tn", UserRole.ADMIN, "Tunis", "Tunisie");
            AppUser khalil = user("Khalil", "Belhedi", "khalil.belhedi@esprit.tn", UserRole.ALUMNI, "Tunis", "Tunisie");
            AppUser eya = user("Eya", "Rahmouni", "eya.rahmouni@esprit.tn", UserRole.ALUMNI, "Tunis", "Tunisie");
            AppUser fedi = user("Fedi", "Mouelhi", "fedi.mouelhi@esprit.tn", UserRole.ALUMNI, "Tunis", "Tunisie");
            AppUser student = user("Yasmine", "Ben Ali", "yasmine.benali@esprit.tn", UserRole.STUDENT, "Tunis", "Tunisie");
            userRepository.save(admin);
                userRepository.save(khalil);
                userRepository.save(eya);
                userRepository.save(fedi);
                userRepository.save(student);

            Company espritPrivate = company("ESPRIT (Ecole Superieure Privee d'Ingenierie et de Technologies)", "Ecole d'ingenierie et technologies", admin);
            Company esprit = company("Esprit", "Honoris United Universities", admin);
            Company business = company("Esprit School of Business", "Business school", admin);
            companyRepository.save(espritPrivate);
                companyRepository.save(esprit);
                companyRepository.save(business);

            Industry software = industry("Computer Software", "Developpement logiciel", admin);
            Industry it = industry("Information Technology and Services", "Services IT", admin);
            Industry security = industry("Computer & Network Security", "Securite reseau", admin);
            industryRepository.save(software);
                industryRepository.save(it);
                industryRepository.save(security);

            JobFunction engineering = jobFunction("Engineering", "Software engineering", admin);
            JobFunction informationTechnology = jobFunction("Information Technology", "Infrastructure et IT", admin);
            JobFunction consulting = jobFunction("Consulting", "Conseil", admin);
            JobFunction education = jobFunction("Education", "Formation et enseignement", admin);
            JobFunction businessDevelopment = jobFunction("Business Development", "Developpement business", admin);
            jobFunctionRepository.save(engineering);
                jobFunctionRepository.save(informationTechnology);
                jobFunctionRepository.save(consulting);
                jobFunctionRepository.save(education);
                jobFunctionRepository.save(businessDevelopment);

            MentorProfile p1 = profile(khalil, espritPrivate, software, engineering, "Software Engineer", "Mentor alumni disponible pour aider les etudiants Esprit a preparer leurs entretiens.", admin, Set.of("Java", "Spring Boot", "Angular"));
            MentorProfile p2 = profile(eya, esprit, it, informationTechnology, "IT Consultant", "Accompagnement sur les choix de carriere IT et les stages.", admin, Set.of("Cloud", "ITSM", "Agile"));
            MentorProfile p3 = profile(fedi, business, security, consulting, "Cybersecurity Consultant", "Conseils en cybersecurite, reseaux et certification.", admin, Set.of("Security", "Networks", "Audit"));
            mentorProfileRepository.save(p1);
                mentorProfileRepository.save(p2);
                mentorProfileRepository.save(p3);

            MentoringSettings settings = new MentoringSettings();
            settings.setUser(khalil);
            settings.setMaxMentees(1);
            settings.setOfferHelpOptions(new LinkedHashSet<>(Set.of(HelpOption.INTRODUCTION_TO_CONNECTIONS, HelpOption.ANSWER_INDUSTRY_QUESTIONS, HelpOption.OPEN_DOORS_AT_WORKPLACE, HelpOption.MEET_FOR_COFFEE)));
            settings.setSeekHelpOptions(new LinkedHashSet<>(Set.of(HelpOption.INTRODUCTION_TO_CONNECTIONS, HelpOption.ANSWER_INDUSTRY_QUESTIONS, HelpOption.OPEN_DOORS_AT_WORKPLACE, HelpOption.MEET_FOR_COFFEE)));
            settings.setOfferMentoringGoals(new LinkedHashSet<>(Set.of(MentoringGoal.MENTOR_YOUNG_PROFESSIONAL, MentoringGoal.MENTOR_STUDENT, MentoringGoal.CAREER_ADVICE, MentoringGoal.RESUME_REVIEW, MentoringGoal.INTERNSHIP)));
            settings.setSeekMentoringGoals(new LinkedHashSet<>(Set.of(MentoringGoal.MENTOR_YOUNG_PROFESSIONAL, MentoringGoal.MENTOR_STUDENT, MentoringGoal.CAREER_ADVICE, MentoringGoal.RESUME_REVIEW, MentoringGoal.INTERNSHIP)));
            settings.setCreatedBy(admin);
            settings.setUpdatedBy(admin);
            settingsRepository.save(settings);
        });
    }

    @Bean
    @Order(2)
    CommandLineRunner backfillUserLocations(MentorProfileRepository mentorProfileRepository,
                                           AppUserRepository userRepository,
                                           TransactionTemplate transactionTemplate) {
        return args -> transactionTemplate.executeWithoutResult(status -> {
            mentorProfileRepository.findAll().forEach(profile -> {
                AppUser user = profile.getUser();
                boolean changed = false;
                if (user.getLocationLatitude() == null && profile.getLatitude() != null) {
                    user.setLocationLatitude(profile.getLatitude());
                    changed = true;
                }
                if (user.getLocationLongitude() == null && profile.getLongitude() != null) {
                    user.setLocationLongitude(profile.getLongitude());
                    changed = true;
                }
                if (!StringUtils.hasText(user.getLocationAddress()) && StringUtils.hasText(profile.getAddress())) {
                    user.setLocationAddress(profile.getAddress());
                    changed = true;
                }
                if (!StringUtils.hasText(user.getLocationLabel()) && StringUtils.hasText(user.getLocationCity())) {
                    user.setLocationLabel(user.getLocationCity());
                    changed = true;
                }
                if (changed) {
                    userRepository.save(user);
                }
            });
        });
    }

    @Bean
    @Order(3)
    CommandLineRunner seedFrontendIntegratedData(AppUserRepository userRepository,
                                                CompanyRepository companyRepository,
                                                IndustryRepository industryRepository,
                                                JobFunctionRepository jobFunctionRepository,
                                                MentorProfileRepository mentorProfileRepository,
                                                MatchingScoreRepository matchingScoreRepository,
                                                MentoringSettingsRepository settingsRepository,
                                                DirectConversationRepository directConversationRepository,
                                                DirectMessageRepository directMessageRepository,
                                                VideoCallSessionRepository videoCallSessionRepository,
                                                UserInteractionRepository userInteractionRepository,
                                                TransactionTemplate transactionTemplate) {
        return args -> transactionTemplate.executeWithoutResult(status -> {
            AppUser admin = userRepository.findFirstByRole(UserRole.ADMIN)
                    .orElseGet(() -> userRepository.save(user("Admin", "Esprit", "admin@esprit.tn", UserRole.ADMIN, "Tunis", "Tunisie")));
            AppUser currentStudent = userRepository.findByEmailIgnoreCase("yasmine.benali@esprit.tn")
                    .orElseGet(() -> userRepository.save(user("Yasmine", "Ben Ali", "yasmine.benali@esprit.tn", UserRole.STUDENT, "Tunis", "Tunisie")));

            Company esprit = findOrCreateCompany(companyRepository, "Esprit", "Honoris United Universities", admin);
            Industry computing = findOrCreateIndustry(industryRepository, "Computing", "Software and AI engineering", admin);
            Industry mechanical = findOrCreateIndustry(industryRepository, "Mechanical & Electronic Engineering", "Mechanical and electronic engineering", admin);
            JobFunction engineering = findOrCreateJobFunction(jobFunctionRepository, "Engineering", "Engineering", admin);
            JobFunction ai = findOrCreateJobFunction(jobFunctionRepository, "Artificial Intelligence", "AI engineering", admin);

            MentorProfile khalil = ensureProfile(
                    mentorProfileRepository,
                    userRepository.findByEmailIgnoreCase("khalil.belhedi@esprit.tn")
                            .orElseGet(() -> userRepository.save(user("Khalil", "Belhedi", "khalil.belhedi@esprit.tn", UserRole.ALUMNI, "Tunis", "Tunisie"))),
                    esprit,
                    computing,
                    engineering,
                    "Student",
                    "Architecture",
                    "Engineering degree",
                    "2026",
                    "ESE - Esprit School of Engineering",
                    admin,
                    Set.of("Mentor a young professional", "Mentor a student", "Career advice", "Resume review", "Internship")
            );
            MentorProfile wael = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "Wael", "ABDELHEDI", "wael.abdelhedi@esprit.tn", admin), esprit, computing, engineering, "IT Engineering student specialized in ERP-Business Intelligence", "Computing", "Engineering degree", "2026", "ESE - Esprit School of Engineering", admin, Set.of("ERP", "Business Intelligence", "Angular"));
            MentorProfile mouwafek = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "Mouwafek", "Abdellaoui", "mouwafek.abdellaoui@esprit.tn", admin), esprit, mechanical, engineering, "Mechanical & Electronic Engineering", "Mechanical & Electronic Engineering", "Engineering degree", "2025", "ESE - Esprit School of Engineering", admin, Set.of("Mechanical", "Electronic", "Career advice"));
            MentorProfile molka = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "Molka", "Abdennadher", "molka.abdennadher@esprit.tn", admin), esprit, computing, ai, "AI Engineering Student", "AI Engineering", "Engineering degree", "2026", "ESE - Esprit School of Engineering", admin, Set.of("AI", "Resume review", "Internship"));
            MentorProfile mahmoud = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "Mahmoud", "Abdulkareem", "mahmoud.abdulkareem@esprit.tn", admin), esprit, computing, engineering, "Computing", "Computing", "Engineering degree", "2024", "ESE - Esprit School of Engineering", admin, Set.of("Computing", "Career advice"));
            MentorProfile eyaAbid = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "Eya", "Abid", "eya.abid@esprit.tn", admin), esprit, computing, engineering, "Computing", "Computing", "Engineering degree", "2025", "ESE - Esprit School of Engineering", admin, Set.of("Computing", "Internship"));
            MentorProfile lina = ensureProfile(mentorProfileRepository, findOrCreateUser(userRepository, "lina", "abidi", "lina.abidi@esprit.tn", admin), esprit, computing, engineering, "Computing", "Computing", "Engineering degree", "2026", "ESE - Esprit School of Engineering", admin, Set.of("Computing", "Mentor a student"));

            for (MentorProfile profile : Set.of(khalil, wael, mouwafek, molka, mahmoud, eyaAbid, lina)) {
                ensureMatching(matchingScoreRepository, admin, profile, admin);
                ensureMatching(matchingScoreRepository, currentStudent, profile, admin);
                ensureSettings(settingsRepository, profile.getUser(), admin);
            }

            ensureConversation(directConversationRepository, directMessageRepository, admin, khalil.getUser());
            ensureEndedVideoCall(videoCallSessionRepository, admin, khalil.getUser(), khalil);
            ensureInteraction(userInteractionRepository, admin, khalil.getUser(), khalil, InteractionType.PROFILE_VIEWED, "Viewed profile of " + khalil.getUser().getFullName());
        });
    }

    private AppUser user(String firstName, String lastName, String email, UserRole role, String city, String country) {
        AppUser user = new AppUser();
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setEmail(email);
        user.setRole(role);
        user.setLocationCity(city);
        user.setLocationCountry(country);
        user.setLocationLabel(city);
        user.setLocationAddress(city + ", " + country);
        user.setLocationLatitude(36.8065);
        user.setLocationLongitude(10.1815);
        return user;
    }

    private Company company(String name, String description, AppUser admin) {
        Company company = new Company();
        company.setName(name);
        company.setDescription(description);
        company.setCreatedBy(admin);
        company.setUpdatedBy(admin);
        return company;
    }

    private Industry industry(String name, String description, AppUser admin) {
        Industry industry = new Industry();
        industry.setName(name);
        industry.setDescription(description);
        industry.setCreatedBy(admin);
        industry.setUpdatedBy(admin);
        return industry;
    }

    private JobFunction jobFunction(String name, String description, AppUser admin) {
        JobFunction jobFunction = new JobFunction();
        jobFunction.setName(name);
        jobFunction.setDescription(description);
        jobFunction.setCreatedBy(admin);
        jobFunction.setUpdatedBy(admin);
        return jobFunction;
    }

    private MentorProfile profile(AppUser user, Company company, Industry industry, JobFunction jobFunction, String title, String biography, AppUser admin, Set<String> skills) {
        MentorProfile profile = new MentorProfile();
        profile.setUser(user);
        profile.setCompany(company);
        profile.setIndustry(industry);
        profile.setJobFunction(jobFunction);
        profile.setJobTitle(title);
        profile.setBiography(biography);
        profile.setFieldOfStudy(industry.getName());
        profile.setDegree("Engineering degree");
        profile.setGraduationYear("2026");
        profile.setInstitutionProgram("ESE - Esprit School of Engineering");
        profile.setPhone("+216 00 000 000");
        profile.setAddress("Tunis, Tunisie");
        profile.setLatitude(36.8065);
        profile.setLongitude(10.1815);
        profile.setAvailable(true);
        profile.setMatchPercentage(42);
        profile.setSkills(new LinkedHashSet<>(skills));
        profile.setCreatedBy(admin);
        profile.setUpdatedBy(admin);
        return profile;
    }

    private AppUser findOrCreateUser(AppUserRepository repository, String firstName, String lastName, String email, AppUser admin) {
        return repository.findByEmailIgnoreCase(email)
                .orElseGet(() -> repository.save(user(firstName, lastName, email, UserRole.STUDENT, "Tunis", "Tunisie")));
    }

    private Company findOrCreateCompany(CompanyRepository repository, String name, String description, AppUser admin) {
        return repository.findAll().stream()
                .filter(company -> company.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElseGet(() -> repository.save(company(name, description, admin)));
    }

    private Industry findOrCreateIndustry(IndustryRepository repository, String name, String description, AppUser admin) {
        return repository.findAll().stream()
                .filter(industry -> industry.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElseGet(() -> repository.save(industry(name, description, admin)));
    }

    private JobFunction findOrCreateJobFunction(JobFunctionRepository repository, String name, String description, AppUser admin) {
        return repository.findAll().stream()
                .filter(jobFunction -> jobFunction.getName().equalsIgnoreCase(name))
                .findFirst()
                .orElseGet(() -> repository.save(jobFunction(name, description, admin)));
    }

    private MentorProfile ensureProfile(MentorProfileRepository repository,
                                        AppUser user,
                                        Company company,
                                        Industry industry,
                                        JobFunction jobFunction,
                                        String title,
                                        String fieldOfStudy,
                                        String degree,
                                        String graduationYear,
                                        String institutionProgram,
                                        AppUser admin,
                                        Set<String> skills) {
        MentorProfile profile = repository.findByUserId(user.getId()).orElseGet(MentorProfile::new);
        profile.setUser(user);
        profile.setCompany(company);
        profile.setIndustry(industry);
        profile.setJobFunction(jobFunction);
        profile.setJobTitle(title);
        profile.setBiography(fieldOfStudy + ", " + institutionProgram);
        profile.setFieldOfStudy(fieldOfStudy);
        profile.setDegree(degree);
        profile.setGraduationYear(graduationYear);
        profile.setInstitutionProgram(institutionProgram);
        profile.setOtherEducationDegree(degree);
        profile.setOtherEducationGraduationYear(graduationYear);
        profile.setPhone("+216 00 000 000");
        profile.setAddress("Tunis, Tunisie");
        profile.setLatitude(36.8065);
        profile.setLongitude(10.1815);
        profile.setAvailable(true);
        profile.setMatchPercentage(42);
        profile.setSkills(new LinkedHashSet<>(skills));
        if (profile.getCreatedBy() == null) {
            profile.setCreatedBy(admin);
        }
        profile.setUpdatedBy(admin);
        return repository.save(profile);
    }

    private void ensureMatching(MatchingScoreRepository repository, AppUser user, MentorProfile profile, AppUser admin) {
        MatchingScore score = repository.findByUserIdAndMentorProfileId(user.getId(), profile.getId()).orElseGet(MatchingScore::new);
        score.setUser(user);
        score.setMentorProfile(profile);
        score.setScore(profile.getMatchPercentage());
        score.setRecommended(true);
        score.setCalculatedAt(LocalDateTime.now());
        score.setReasons(new LinkedHashSet<>(Set.of("Shared Esprit community", "Relevant mentoring goals", "Available mentor")));
        if (score.getCreatedBy() == null) {
            score.setCreatedBy(admin);
        }
        score.setUpdatedBy(admin);
        repository.save(score);
    }

    private void ensureSettings(MentoringSettingsRepository repository, AppUser user, AppUser admin) {
        MentoringSettings settings = repository.findByUserId(user.getId()).orElseGet(MentoringSettings::new);
        settings.setUser(user);
        settings.setMaxMentees(3);
        settings.setOfferHelpOptions(new LinkedHashSet<>(Set.of(HelpOption.INTRODUCTION_TO_CONNECTIONS, HelpOption.ANSWER_INDUSTRY_QUESTIONS, HelpOption.OPEN_DOORS_AT_WORKPLACE, HelpOption.MEET_FOR_COFFEE)));
        settings.setSeekHelpOptions(new LinkedHashSet<>(Set.of(HelpOption.INTRODUCTION_TO_CONNECTIONS, HelpOption.ANSWER_INDUSTRY_QUESTIONS, HelpOption.OPEN_DOORS_AT_WORKPLACE, HelpOption.MEET_FOR_COFFEE)));
        settings.setOfferMentoringGoals(new LinkedHashSet<>(Set.of(MentoringGoal.MENTOR_YOUNG_PROFESSIONAL, MentoringGoal.MENTOR_STUDENT, MentoringGoal.CAREER_ADVICE, MentoringGoal.RESUME_REVIEW, MentoringGoal.INTERNSHIP)));
        settings.setSeekMentoringGoals(new LinkedHashSet<>(Set.of(MentoringGoal.MENTOR_YOUNG_PROFESSIONAL, MentoringGoal.MENTOR_STUDENT, MentoringGoal.CAREER_ADVICE, MentoringGoal.RESUME_REVIEW, MentoringGoal.INTERNSHIP)));
        if (settings.getCreatedBy() == null) {
            settings.setCreatedBy(admin);
        }
        settings.setUpdatedBy(admin);
        repository.save(settings);
    }

    private void ensureConversation(DirectConversationRepository conversationRepository,
                                    DirectMessageRepository messageRepository,
                                    AppUser currentUser,
                                    AppUser contact) {
        DirectConversation conversation = conversationRepository.findBetween(currentUser.getId(), contact.getId()).orElseGet(() -> {
            DirectConversation created = new DirectConversation();
            created.setParticipantOne(currentUser);
            created.setParticipantTwo(contact);
            created.setLastMessageAt(LocalDateTime.now().minusHours(2));
            return conversationRepository.save(created);
        });

        List<DirectMessage> messages = messageRepository.findByConversationIdOrderByCreatedAtAsc(conversation.getId());
        if (!messages.isEmpty()) {
            return;
        }

        DirectMessage message = new DirectMessage();
        message.setConversation(conversation);
        message.setSender(currentUser);
        message.setRecipient(contact);
        message.setBody("Hi " + contact.getFullName() + ", I would like to connect about mentoring.");
        messageRepository.save(message);
        conversation.setLastMessageAt(LocalDateTime.now().minusHours(2));
        conversationRepository.save(conversation);
    }

    private void ensureEndedVideoCall(VideoCallSessionRepository repository,
                                      AppUser currentUser,
                                      AppUser contact,
                                      MentorProfile profile) {
        if (!repository.findBetween(currentUser.getId(), contact.getId()).isEmpty()) {
            return;
        }

        VideoCallSession session = new VideoCallSession();
        session.setInitiator(currentUser);
        session.setRecipient(contact);
        session.setMentorProfile(profile);
        session.setMeetingId("793507 793964 Dkqzace");
        session.setDisplayName("Rahmeni Eya");
        session.setStatus(VideoCallStatus.ENDED);
        session.setStartedAt(LocalDateTime.now().minusDays(1).minusMinutes(6));
        session.setEndedAt(LocalDateTime.now().minusDays(1));
        session.setDurationSeconds(360);
        repository.save(session);
    }

    private void ensureInteraction(UserInteractionRepository repository,
                                   AppUser actor,
                                   AppUser targetUser,
                                   MentorProfile targetMentorProfile,
                                   InteractionType type,
                                   String summary) {
        boolean alreadyExists = repository.findByActorIdOrderByOccurredAtDesc(actor.getId()).stream()
                .anyMatch(interaction -> interaction.getType() == type
                        && interaction.getTargetUser() != null
                        && interaction.getTargetUser().getId().equals(targetUser.getId()));
        if (alreadyExists) {
            return;
        }

        UserInteraction interaction = new UserInteraction();
        interaction.setActor(actor);
        interaction.setTargetUser(targetUser);
        interaction.setTargetMentorProfile(targetMentorProfile);
        interaction.setType(type);
        interaction.setSummary(summary);
        interaction.setOccurredAt(LocalDateTime.now().minusHours(1));
        repository.save(interaction);
    }
}
