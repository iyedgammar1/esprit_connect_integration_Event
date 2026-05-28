package com.esprit.social.config;

import com.esprit.social.entity.User;
import com.esprit.social.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Crée un utilisateur ADMIN de test au démarrage si la base est vide.
 * Email : admin@test.tn / Password : admin123
 */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        if (userRepository.findByEmail("admin@test.tn").isEmpty()) {
            User admin = User.builder()
                    .fullName("Admin Test")
                    .email("admin@test.tn")
                    .password(passwordEncoder.encode("admin123"))
                    .role(User.Role.ADMIN)
                    .build();
            userRepository.save(admin);
            System.out.println(">>> Utilisateur de test créé : admin@test.tn / admin123");
        }
    }
}
