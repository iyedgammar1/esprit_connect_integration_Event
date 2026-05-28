package com.esprit.social.config;

import com.esprit.social.entity.*;
import com.esprit.social.repository.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Seeds the database with sample data the first time the app starts
 * (when there are no posts yet). Useful for showcasing the /admin/stats screen.
 *
 * Idempotent: skipped if posts already exist.
 */
@Component
@RequiredArgsConstructor
@Profile("!test")
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final ReactionRepository reactionRepository;
    private final ReportRepository reportRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;

    private final Random rnd = new Random(42);

    @Override
    @Transactional
    public void run(String... args) {
        if (postRepository.count() > 0) {
            log.info("DataSeeder: skipping (database already has {} posts).", postRepository.count());
            return;
        }
        log.info("DataSeeder: empty database detected — seeding sample data…");

        List<User> users = seedUsers();
        List<Post> posts = seedPosts(users);
        seedComments(posts, users);
        seedReactions(posts, users);
        seedReports(posts, users);

        log.info("DataSeeder: done. {} users, {} posts, {} comments, {} reactions, {} reports",
                userRepository.count(), postRepository.count(),
                commentRepository.count(), reactionRepository.count(), reportRepository.count());
    }

    // ---------------- Users ----------------
    private List<User> seedUsers() {
        record Seed(String fullName, String email, User.Role role) {}
        List<Seed> seeds = List.of(
                new Seed("Admin Esprit",      "admin@esprit.tn",      User.Role.ADMIN),
                new Seed("Molka Ben Ali",     "molka@esprit.tn",      User.Role.STUDENT),
                new Seed("Yassine Trabelsi",  "yassine@esprit.tn",    User.Role.STUDENT),
                new Seed("Sarra Mahmoudi",    "sarra@esprit.tn",      User.Role.STUDENT),
                new Seed("Karim Bouzid",      "karim@esprit.tn",      User.Role.STUDENT),
                new Seed("Nour Hamdi",        "nour.alumni@esprit.tn",User.Role.ALUMNI),
                new Seed("Mehdi Jlassi",      "mehdi.alumni@esprit.tn",User.Role.ALUMNI),
                new Seed("Imen Saidi",        "imen.alumni@esprit.tn",User.Role.ALUMNI),
                new Seed("TechCorp RH",       "rh@techcorp.tn",       User.Role.RECRUITER),
                new Seed("Vermeg Talent",     "hr@vermeg.tn",         User.Role.RECRUITER)
        );

        List<User> created = new ArrayList<>();
        String hash = passwordEncoder.encode("Password123!");
        for (Seed s : seeds) {
            if (userRepository.findByEmail(s.email()).isPresent()) {
                created.add(userRepository.findByEmail(s.email()).get());
                continue;
            }
            User u = User.builder()
                    .fullName(s.fullName())
                    .email(s.email())
                    .password(hash)
                    .role(s.role())
                    .build();
            created.add(userRepository.save(u));
        }
        return created;
    }

    // ---------------- Posts ----------------
    private List<Post> seedPosts(List<User> users) {
        record PostSeed(String content, Post.PostType type, String mediaUrl, int daysAgo) {}
        List<PostSeed> seeds = List.of(
            new PostSeed("Très fière de partager mon nouveau projet PFE — un système de recommandation basé sur le ML pour les étudiants Esprit !", Post.PostType.ARTICLE, null, 1),
            new PostSeed("Conférence demain à Esprit sur l'IA générative. Qui sera là ? #IA #Esprit", Post.PostType.TEXT, null, 2),
            new PostSeed("Photo de l'événement Hack'Esprit 2026, ambiance incroyable !", Post.PostType.IMAGE, "https://picsum.photos/seed/hack/800/500", 3),
            new PostSeed("TechCorp recrute 5 développeurs Full-Stack (Angular/Spring Boot). Profils alumni Esprit bienvenus !", Post.PostType.JOB_SHARE, null, 3),
            new PostSeed("Tips pour préparer ses entretiens techniques : LeetCode + projets perso. Croyez-moi ça change tout.", Post.PostType.TEXT, null, 4),
            new PostSeed("Mon nouvel article sur Medium : 'Architecture microservices avec Spring Cloud' — feedback bienvenu !", Post.PostType.ARTICLE, null, 5),
            new PostSeed("Belle journée à Esprit Ariana 🌞", Post.PostType.IMAGE, "https://picsum.photos/seed/campus/800/500", 6),
            new PostSeed("Quel framework front préférez-vous en 2026 : Angular, React ou Vue ?", Post.PostType.TEXT, null, 7),
            new PostSeed("Stage PFE disponible chez Vermeg en Data Engineering. MP pour plus d'infos.", Post.PostType.JOB_SHARE, null, 8),
            new PostSeed("Soirée alumni Esprit la semaine prochaine. Inscriptions ouvertes !", Post.PostType.TEXT, null, 9),
            new PostSeed("Fier d'avoir décroché mon premier CDI en tant que Cloud Engineer chez AWS !", Post.PostType.TEXT, null, 10),
            new PostSeed("Tutoriel complet : déployer une app Angular + Spring Boot sur Docker.", Post.PostType.ARTICLE, null, 12),
            new PostSeed("Photo de l'équipe gagnante du concours robotique 🤖", Post.PostType.IMAGE, "https://picsum.photos/seed/robot/800/500", 13),
            new PostSeed("Recherche un coéquipier pour le hackathon Orange. DM !", Post.PostType.TEXT, null, 14),
            new PostSeed("Offre : Data Scientist Junior chez TechCorp. CDI, salaire attractif.", Post.PostType.JOB_SHARE, null, 15),
            new PostSeed("Workshop Kubernetes ce samedi à Esprit, places limitées.", Post.PostType.TEXT, null, 17),
            new PostSeed("Retour sur ma participation à GITEX Africa 2026 🚀", Post.PostType.ARTICLE, null, 19),
            new PostSeed("Quelqu'un a des ressources sur l'apprentissage par renforcement ?", Post.PostType.TEXT, null, 21),
            new PostSeed("Photo de remise de diplômes promo 2024 🎓", Post.PostType.IMAGE, "https://picsum.photos/seed/grad/800/500", 23),
            new PostSeed("Nous recrutons un Architecte Logiciel Senior à Tunis. 8+ ans d'expérience.", Post.PostType.JOB_SHARE, null, 24),
            new PostSeed("Mon avis sur le nouveau cursus Cyber Security à Esprit.", Post.PostType.ARTICLE, null, 26),
            new PostSeed("Bonjour la communauté ! Nouveau ici 👋", Post.PostType.TEXT, null, 27),
            new PostSeed("Image du projet final IoT — capteur de qualité de l'air connecté.", Post.PostType.IMAGE, "https://picsum.photos/seed/iot/800/500", 28),
            new PostSeed("CDI Backend Java/Spring chez une scale-up tunisienne. Remote possible.", Post.PostType.JOB_SHARE, null, 29),
            new PostSeed("Récap de l'année universitaire : 4 projets, 2 stages, 1 PFE. ", Post.PostType.TEXT, null, 30)
        );

        List<Post> saved = new ArrayList<>();
        for (int i = 0; i < seeds.size(); i++) {
            PostSeed s = seeds.get(i);
            User author = users.get(1 + (i % (users.size() - 1))); // skip admin
            Post p = postRepository.save(Post.builder()
                    .author(author)
                    .content(s.content())
                    .type(s.type())
                    .mediaUrl(s.mediaUrl())
                    .status(Post.PostStatus.ACTIVE)
                    .build());
            // Backdate created_at to spread posts over the last 30 days
            LocalDateTime past = LocalDateTime.now().minusDays(s.daysAgo()).minusHours(rnd.nextInt(20));
            jdbc.update("UPDATE posts SET created_at = ?, updated_at = ? WHERE id = ?", past, past, p.getId());
            p.setCreatedAt(past);
            p.setUpdatedAt(past);
            saved.add(p);
        }
        return saved;
    }

    // ---------------- Comments ----------------
    private void seedComments(List<Post> posts, List<User> users) {
        String[] samples = {
                "Excellent partage, merci !",
                "Très intéressant, j'aimerais en savoir plus.",
                "Bravo pour ce projet 👏",
                "Je suis intéressé(e), je t'envoie un MP.",
                "Super initiative !",
                "Ça motive vraiment, merci pour le partage.",
                "Tu peux partager le lien stp ?",
                "Top, je m'inscris !",
                "C'est exactement ce que je cherchais.",
                "Félicitations 🎉",
                "Quelqu'un a un retour d'expérience ?",
                "Je recommande à 100%."
        };
        for (Post p : posts) {
            int n = 1 + rnd.nextInt(4); // 1..4 comments per post
            for (int i = 0; i < n; i++) {
                User author = users.get(rnd.nextInt(users.size()));
                commentRepository.save(Comment.builder()
                        .post(p)
                        .author(author)
                        .content(samples[rnd.nextInt(samples.length)])
                        .build());
            }
        }
    }

    // ---------------- Reactions ----------------
    private void seedReactions(List<Post> posts, List<User> users) {
        Reaction.ReactionType[] types = Reaction.ReactionType.values();
        for (Post p : posts) {
            // Each user has a chance to react to this post
            Collections.shuffle(users, rnd);
            int reactors = 2 + rnd.nextInt(Math.min(users.size(), 6));
            for (int i = 0; i < reactors; i++) {
                User u = users.get(i);
                if (reactionRepository.existsByUserIdAndPostId(u.getId(), p.getId())) continue;
                Reaction.ReactionType t = pickWeightedReaction(types);
                reactionRepository.save(Reaction.builder()
                        .post(p).user(u).type(t).build());
            }
        }
    }

    /** LIKE / LOVE / CONGRATS are more common — weighted picker. */
    private Reaction.ReactionType pickWeightedReaction(Reaction.ReactionType[] all) {
        int r = rnd.nextInt(100);
        if (r < 45) return Reaction.ReactionType.LIKE;
        if (r < 65) return Reaction.ReactionType.LOVE;
        if (r < 78) return Reaction.ReactionType.CONGRATS;
        if (r < 86) return Reaction.ReactionType.SUPPORT;
        if (r < 92) return Reaction.ReactionType.WOW;
        if (r < 96) return Reaction.ReactionType.HAHA;
        if (r < 98) return Reaction.ReactionType.SAD;
        return Reaction.ReactionType.ANGRY;
    }

    // ---------------- Reports ----------------
    private void seedReports(List<Post> posts, List<User> users) {
        Report.ReportReason[] reasons = Report.ReportReason.values();
        // 5 reports, mostly pending
        for (int i = 0; i < 5; i++) {
            Post target = posts.get(rnd.nextInt(posts.size()));
            User reporter = users.get(rnd.nextInt(users.size()));
            if (reportRepository.existsByReporterIdAndPostId(reporter.getId(), target.getId())) continue;
            Report.ReportStatus status = (i < 3) ? Report.ReportStatus.PENDING
                    : (i == 3 ? Report.ReportStatus.RESOLVED : Report.ReportStatus.DISMISSED);
            reportRepository.save(Report.builder()
                    .post(target)
                    .reporter(reporter)
                    .reason(reasons[rnd.nextInt(reasons.length)])
                    .description("Signalement de démonstration #" + (i + 1))
                    .status(status)
                    .build());
        }
    }
}
