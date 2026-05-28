package com.esprit.social.config;

import com.esprit.social.entity.Post;
import com.esprit.social.entity.Tag;
import com.esprit.social.entity.User;
import com.esprit.social.repository.PostRepository;
import com.esprit.social.repository.TagRepository;
import com.esprit.social.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
@Order(2)
@RequiredArgsConstructor
public class DemoDataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PostRepository postRepository;
    private final TagRepository tagRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.count() >= 5) return;

        String pwd = passwordEncoder.encode("demo123");

        List<User> users = userRepository.saveAll(List.of(
            makeUser("Ahmed Ben Ali",     "ahmed@esprit.tn",   pwd, User.Role.STUDENT),
            makeUser("Sarra Trabelsi",    "sarra@esprit.tn",   pwd, User.Role.STUDENT),
            makeUser("Mohamed Khelil",    "mohamed@esprit.tn", pwd, User.Role.ALUMNI),
            makeUser("Leila Mansouri",    "leila@esprit.tn",   pwd, User.Role.RECRUITER),
            makeUser("Yassine Gharbi",    "yassine@esprit.tn", pwd, User.Role.STUDENT),
            makeUser("Rim Bouaziz",       "rim@esprit.tn",     pwd, User.Role.ALUMNI),
            makeUser("Khalil Ferchichi",  "khalil@esprit.tn",  pwd, User.Role.STUDENT),
            makeUser("Nour Hamdi",        "nour@esprit.tn",    pwd, User.Role.RECRUITER),
            makeUser("Aziz Chabbi",       "aziz@esprit.tn",    pwd, User.Role.ALUMNI),
            makeUser("Fatma Guesmi",      "fatma@esprit.tn",   pwd, User.Role.STUDENT)
        ));

        for (User u : users) {
            postRepository.saveAll(postsFor(u));
        }

        System.out.println(">>> Demo data créée : 10 utilisateurs, 100 publications.");
    }

    // ──────────────────────────────────────────────────────────────
    //  Posts per user  (10 per user, varied content/type/tags)
    // ──────────────────────────────────────────────────────────────
    private List<Post> postsFor(User u) {
        String n = u.getFullName().split(" ")[0];
        boolean isStudent   = u.getRole() == User.Role.STUDENT;
        boolean isAlumni    = u.getRole() == User.Role.ALUMNI;
        boolean isRecruiter = u.getRole() == User.Role.RECRUITER;

        List<Post> posts = new ArrayList<>();

        if (isStudent) {
            posts.add(post(u, Post.PostType.TEXT,
                n + " vient de terminer son projet Angular + Spring Boot ! 🎉 Très fier du résultat final après 3 semaines de travail intensif. Merci à toute l'équipe Esprit pour le soutien ! #angular #springboot #esprit #projet",
                tags("angular", "springboot", "esprit", "projet")));

            posts.add(post(u, Post.PostType.TEXT,
                "Recherche un stage PFE en développement web (juin–septembre). Compétences : Java 17, Angular 17, MySQL, Docker. N'hésitez pas à me contacter 📩 #stage #pfe #java #angular",
                tags("stage", "pfe", "java", "angular")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "📚 Retour d'expérience sur mon cours de Spring Security à Esprit. Les notions de JWT, OAuth2 et les filtres d'authentification sont vraiment passionnantes. Je partage ici mes notes de cours pour ceux qui débutent. #springsecurity #jwt #esprit #securite",
                tags("springsecurity", "jwt", "esprit", "securite")));

            posts.add(post(u, Post.PostType.TEXT,
                "Conseil du jour pour les étudiants en GL : ne négligez pas les tests unitaires ! J'ai perdu une semaine à déboguer un bug qui aurait été détecté en 5 min avec JUnit. 💡 #esprit #junit #bonpratiques #dev",
                tags("esprit", "junit", "bonpratiques", "dev")));

            posts.add(post(u, Post.PostType.TEXT,
                "🎓 Félicitations à tous ceux qui ont soutenu leur PFE cette semaine ! Vous avez travaillé dur et ça se voit. Bonne continuation dans vos carrières ! #diplome #esprit #pfe #fierte",
                tags("diplome", "esprit", "pfe", "fierte")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "Comment j'ai optimisé mes requêtes SQL pour réduire le temps de chargement de 70% ? J'utilise des index, des requêtes JPQL natives et le lazy loading de Hibernate. Article complet en commentaire 👇 #sql #hibernate #performance #java",
                tags("sql", "hibernate", "performance", "java")));

            posts.add(post(u, Post.PostType.TEXT,
                "Qui est partant pour une session de révision Git / GitHub ce weekend à la bibliothèque Esprit ? On peut se retrouver samedi à 10h. Répondez en commentaire ! 🤝 #git #github #esprit #collaboration",
                tags("git", "github", "esprit", "collaboration")));

            posts.add(post(u, Post.PostType.TEXT,
                "Mon premier déploiement sur Docker réussi ! 🐳 L'image Spring Boot + Angular en multi-stage build tourne parfaitement. Un grand merci aux tutos de la communauté. #docker #devops #esprit #deploiement",
                tags("docker", "devops", "esprit", "deploiement")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "Introduction aux microservices avec Spring Cloud : pourquoi passer d'une architecture monolithique à des microservices ? Dans cet article je compare les deux approches avec des exemples concrets tirés de mon PFE. #microservices #springcloud #architecture #esprit",
                tags("microservices", "springcloud", "architecture", "esprit")));

            posts.add(post(u, Post.PostType.TEXT,
                "🚀 Je viens d'obtenir ma certification Oracle Java SE 17 ! Des mois de préparation mais ça valait vraiment le coup. Pour ceux qui préparent la certification, je partage mes ressources en DM. #java #certification #oracle #esprit",
                tags("java", "certification", "oracle", "esprit")));
        }

        if (isAlumni) {
            posts.add(post(u, Post.PostType.TEXT,
                n + " – Alumni Esprit 2021. Aujourd'hui je travaille comme Tech Lead chez une startup fintech à Tunis. Mon conseil aux étudiants : investissez dans les soft skills autant que les hard skills 💼 #alumni #esprit #carriere #conseil",
                tags("alumni", "esprit", "carriere", "conseil")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "🏢 Mon entreprise recrute un développeur Full Stack Java/Angular (2 ans d'expérience minimum). Poste basé à Tunis, salaire compétitif, télétravail partiel possible. CV à envoyer sur LinkedIn. #emploi #recrutement #java #angular",
                tags("emploi", "recrutement", "java", "angular")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "3 ans après Esprit : ce que j'aurais aimé savoir avant de commencer ma carrière. 1/ Apprenez à lire du code legacy. 2/ La communication est plus importante que le code. 3/ Documentez toujours votre travail. #alumni #carriere #esprit #retour",
                tags("alumni", "carriere", "esprit", "retour")));

            posts.add(post(u, Post.PostType.TEXT,
                "Networking event Esprit Alumni ce vendredi à 18h ! Venez rencontrer des diplômés qui travaillent dans la tech, la finance et le conseil. Places limitées 🎯 #alumni #esprit #networking #evenement",
                tags("alumni", "esprit", "networking", "evenement")));

            posts.add(post(u, Post.PostType.TEXT,
                "Retour sur le Hackathon Esprit 2024 : 48h de code intensif, une équipe soudée et une idée innovante. Nous avons remporté le 2ème prix avec notre solution de gestion agricole connectée 🏆 #hackathon #esprit #innovation #equipe",
                tags("hackathon", "esprit", "innovation", "equipe")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "📢 Opportunité de stage (6 mois) en Data Science chez une grande ESN tunisienne. Profil recherché : Python, ML, bon niveau en maths. Envoyez votre CV + lettre de motivation. #stage #datascience #python #ia",
                tags("stage", "datascience", "python", "ia")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "Comment j'ai décroché mon premier CDI 2 mois après ma soutenance PFE ? En soignant mon profil LinkedIn, en contribuant à des projets open source et en préparant sérieusement les entretiens techniques. #emploi #alumni #linkedin #esprit",
                tags("emploi", "alumni", "linkedin", "esprit")));

            posts.add(post(u, Post.PostType.TEXT,
                "Proud to be an Esprit Alumni 🎓 L'école nous a donné les bases, mais c'est la communauté qui nous a donné les connexions. Merci à tous mes anciens camarades et professeurs ! #esprit #alumni #gratitude #communaute",
                tags("esprit", "alumni", "gratitude", "communaute")));

            posts.add(post(u, Post.PostType.TEXT,
                "DevFest Tunis 2024 : un événement incontournable pour les devs tunisiens ! J'y présenterai une conférence sur les bonnes pratiques CI/CD avec GitHub Actions. Venez nombreux 🎤 #devfest #cicd #github #conference",
                tags("devfest", "cicd", "github", "conference")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "Guide complet : Comment préparer un entretien technique en entreprise ? Structure de réponse aux questions d'algo, projets à présenter, questions à poser au recruteur. Je partage tout ce que j'ai appris. #entretien #emploi #algo #esprit",
                tags("entretien", "emploi", "algo", "esprit")));
        }

        if (isRecruiter) {
            posts.add(post(u, Post.PostType.JOB_SHARE,
                "🚀 Nous recrutons ! Développeur Backend Java Spring Boot (Junior/Confirmé) – CDI – Tunis. Stack : Java 17, Spring Boot 3, PostgreSQL, Docker, Kubernetes. Candidatures ouvertes jusqu'au 30 juin. #recrutement #java #springboot #emploi",
                tags("recrutement", "java", "springboot", "emploi")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "💼 Offre d'emploi : Développeur Frontend Angular (2-5 ans d'expérience). Vous rejoindrez une équipe agile de 8 personnes. Avantages : mutuelle, tickets resto, 2j télétravail/semaine. #angular #frontend #cdi #tunis",
                tags("angular", "frontend", "cdi", "tunis")));

            posts.add(post(u, Post.PostType.TEXT,
                n + " – Responsable RH Tech. Nous participons au forum de l'emploi Esprit le 15 juin. Venez avec vos CV, nous recrutons des profils Java, Angular, DevOps et Data. Rendez-vous sur notre stand ! #emploi #esprit #forumemploi #recrutement",
                tags("emploi", "esprit", "forumemploi", "recrutement")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "🌟 Stage PFE disponible : Développement d'une application mobile (React Native / Flutter). Durée : 4 à 6 mois. Indemnité de stage + possibilité d'embauche. Profils Esprit privilégiés 🎓 #stage #mobile #reactnative #flutter",
                tags("stage", "mobile", "reactnative", "flutter")));

            posts.add(post(u, Post.PostType.TEXT,
                "Conseils pour votre CV tech en 2024 : 1/ Une page maximum. 2/ Mettez vos projets GitHub. 3/ Précisez les technologies avec votre niveau. 4/ Adaptez-le à chaque offre. 5/ Soignez la mise en page. #cv #emploi #conseil #recrutement",
                tags("cv", "emploi", "conseil", "recrutement")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "📊 Nous recrutons un Data Analyst junior pour rejoindre notre équipe BI. Compétences requises : SQL avancé, Power BI ou Tableau, Python (pandas). Poste évolutif vers Data Engineer. #data #analytics #bi #emploi",
                tags("data", "analytics", "bi", "emploi")));

            posts.add(post(u, Post.PostType.TEXT,
                "Questions d'entretien technique les plus fréquentes pour un développeur Java : algorithmes de tri, structures de données, design patterns, questions Spring Boot. Préparez-vous bien ! 💪 #java #entretien #algo #spring",
                tags("java", "entretien", "algo", "spring")));

            posts.add(post(u, Post.PostType.JOB_SHARE,
                "🔧 Offre DevOps Engineer (CDI) : expertise Docker, Kubernetes, Terraform, AWS ou Azure. Vous gérerez l'infrastructure cloud de nos 5 produits SaaS. Excellent package salarial. #devops #cloud #kubernetes #aws",
                tags("devops", "cloud", "kubernetes", "aws")));

            posts.add(post(u, Post.PostType.TEXT,
                "Retour sur notre participation au Salon Tech de Tunis. Rencontré des dizaines de profils Esprit très prometteurs ! La qualité des étudiants tunisiens impressionne chaque année 👏 #esprit #talent #tech #tunis",
                tags("esprit", "talent", "tech", "tunis")));

            posts.add(post(u, Post.PostType.ARTICLE,
                "Ce que les recruteurs tech recherchent vraiment en 2024 : au-delà du diplôme et des compétences techniques, on cherche des profils curieux, capables d'apprendre vite, de communiquer clairement et de travailler en équipe. #recrutement #softskills #emploi #tech",
                tags("recrutement", "softskills", "emploi", "tech")));
        }

        return posts;
    }

    // ──────────────────────────────────────────────────────────────
    //  Helpers
    // ──────────────────────────────────────────────────────────────
    private Post post(User author, Post.PostType type, String content, Set<Tag> postTags) {
        return Post.builder()
                .author(author)
                .type(type)
                .content(content)
                .status(Post.PostStatus.ACTIVE)
                .tags(postTags)
                .build();
    }

    private Set<Tag> tags(String... names) {
        Set<Tag> result = new HashSet<>();
        for (String name : names) {
            String lc = name.toLowerCase();
            result.add(tagRepository.findByName(lc).orElseGet(() ->
                    tagRepository.save(Tag.builder().name(lc).build())));
        }
        return result;
    }

    private User makeUser(String fullName, String email, String password, User.Role role) {
        return User.builder()
                .fullName(fullName)
                .email(email)
                .password(password)
                .role(role)
                .build();
    }
}
