package com.esprit.social;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.FullyQualifiedAnnotationBeanNameGenerator;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@ComponentScan(
        basePackages = {"com.esprit.social", "com.esprit.connect.monitoring"},
        nameGenerator = FullyQualifiedAnnotationBeanNameGenerator.class,
        excludeFilters = @ComponentScan.Filter(
                type = FilterType.ASSIGNABLE_TYPE,
                classes = {
                        com.esprit.connect.monitoring.MonitoringApplication.class,
                        com.esprit.connect.monitoring.config.SecurityConfig.class,
                        com.esprit.connect.monitoring.config.CorsConfig.class
                }
        )
)
@EntityScan(basePackages = {"com.esprit.social.entity", "com.esprit.connect.monitoring.entity"})
@EnableJpaRepositories(basePackages = {"com.esprit.social.repository", "com.esprit.connect.monitoring.repository"})
@EnableScheduling
public class EspritSocialApplication {

    public static void main(String[] args) {
        SpringApplication.run(EspritSocialApplication.class, args);
    }
}
