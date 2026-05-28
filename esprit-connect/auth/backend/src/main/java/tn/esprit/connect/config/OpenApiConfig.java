package tn.esprit.connect.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI espritConnectOpenAPI() {
        final String securitySchemeName = "bearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("Esprit Connect API")
                        .description("Authentification (email/mot de passe, LinkedIn OAuth2 OpenID Connect), gestion des utilisateurs, mot de passe oublié par OTP.")
                        .version("1.0.0")
                        .license(new License().name("Internal").url("https://espritconnect.tn")))
                .servers(List.of(
                        new Server().url("http://localhost:8081/api").description("Local dev")
                ))
                .addSecurityItem(new SecurityRequirement().addList(securitySchemeName))
                .components(new Components()
                        .addSecuritySchemes(securitySchemeName,
                                new SecurityScheme()
                                        .name(securitySchemeName)
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")
                                        .description("Coller le JWT obtenu via /auth/login ou /auth/linkedin/callback")
                        ));
    }
}
