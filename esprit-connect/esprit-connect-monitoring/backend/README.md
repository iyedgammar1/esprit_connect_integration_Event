# Back-End - Esprit Connect Monitoring

## Technologies

- Spring Boot 3.3.5
- Java 17
- Maven
- Spring Web
- Spring Data JPA
- Flyway migrations MySQL
- Spring Actuator
- Spring Validation
- Spring Security configure en `permitAll` pour simplifier le module
- MySQL via XAMPP

## Lancement

```bash
cd backend
mvn spring-boot:run
```

Ou ouvrir `backend/` dans IntelliJ IDEA 2025.2.2 et lancer `MonitoringApplication`.

## Configuration MySQL

Fichier : `src/main/resources/application.properties`

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/esprit_connect_monitoring?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=
spring.jpa.hibernate.ddl-auto=validate
spring.flyway.enabled=true
spring.flyway.locations=classpath:db/migration
```

Les changements de schema sont maintenant versionnes dans `src/main/resources/db/migration`.

## Simuler l'utilisateur connecte

Ajouter le header :

```txt
X-USER-ID: 1
```

Sans header, le back-end utilise le premier utilisateur ADMIN ou le premier utilisateur existant.

## Exemples d'appels

```bash
curl http://localhost:8080/api/monitoring/dashboard

curl -X POST http://localhost:8080/api/monitoring/requests \
  -H "Content-Type: application/json" \
  -H "X-USER-ID: 1" \
  -d '{"mentorProfileId":1,"message":"Bonjour, je souhaite etre accompagne."}'
```
