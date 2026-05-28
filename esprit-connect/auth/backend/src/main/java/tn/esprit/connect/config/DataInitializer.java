package tn.esprit.connect.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.connect.user.AccountStatus;
import tn.esprit.connect.user.RoleName;
import tn.esprit.connect.user.UserEntity;
import tn.esprit.connect.user.UserRepository;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.admin.email}")
    private String adminEmail;

    @Value("${app.admin.password}")
    private String adminPassword;

    /** En dev : réinitialise le mot de passe admin à chaque démarrage si le compte existe déjà. */
    @Value("${app.admin.reset-password-on-startup:true}")
    private boolean resetPasswordOnStartup;

    public DataInitializer(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        ensureDefaultAdmin();
    }

    private void ensureDefaultAdmin() {
        String email = adminEmail.trim().toLowerCase();

        UserEntity admin = userRepository.findByEmailIgnoreCase(email).orElse(null);

        if (admin == null && userRepository.countByRole(RoleName.ADMIN) == 0) {
            admin = new UserEntity();
            admin.setEmail(email);
            admin.setFirstName("Admin");
            admin.setLastName("Esprit Connect");
            admin.setProvider("local");
            log.info("Création du compte administrateur par défaut : {}", email);
        } else if (admin == null) {
            log.warn("Aucun compte pour {}, mais un autre ADMIN existe déjà — création ignorée.", email);
            return;
        } else {
            log.info("Compte administrateur trouvé : {} — vérification des attributs.", email);
        }

        admin.setRole(RoleName.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);
        admin.setEmailVerified(true);
        admin.setProvider("local");

        boolean needsPassword = admin.getPasswordHash() == null
                || resetPasswordOnStartup
                || !passwordEncoder.matches(adminPassword, admin.getPasswordHash());
        if (needsPassword) {
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            log.info("Mot de passe admin (re)défini pour {} (hash invalide ou option reset active)", email);
        } else {
            log.info("Mot de passe admin OK pour {}", email);
        }

        userRepository.save(admin);
        log.info("Administrateur prêt — email: {}, role: {}, status: {}",
                email, admin.getRole(), admin.getStatus());
    }
}
