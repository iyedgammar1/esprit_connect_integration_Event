package tn.esprit.connect.config;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Run: mvn -q compile exec:java -Dexec.mainClass=tn.esprit.connect.config.AdminPasswordHashTool */
public class AdminPasswordHashTool {

    public static void main(String[] args) {
        String hash = new BCryptPasswordEncoder().encode("Admin123!");
        System.out.println(hash);
    }
}
