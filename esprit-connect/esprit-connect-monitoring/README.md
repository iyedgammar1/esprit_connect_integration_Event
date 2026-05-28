# Esprit Connect - Module Monitoring

Projet complet pour le module **Monitoring** de Esprit Connect.

Structure du livrable :

```txt
esprit-connect-monitoring/
├── backend/
├── frontend/
├── database/
│   └── esprit_connect_monitoring.sql
└── README.md
```

## Prerequis

- Java 17 ou plus.
- Maven 3.9 ou plus.
- Node.js 18 ou plus et npm.
- Angular CLI : `npm install -g @angular/cli`.
- XAMPP avec MySQL actif.
- IntelliJ IDEA 2025.2.2 pour ouvrir le back-end.

## 1. Lancer XAMPP et MySQL

1. Ouvrir XAMPP Control Panel.
2. Cliquer sur **Start** devant **MySQL**.
3. Optionnel : cliquer sur **Admin** pour ouvrir phpMyAdmin.

Par defaut, XAMPP utilise :

```txt
host: localhost
port: 3306
user: root
password: vide
database: esprit_connect_monitoring
```

## 2. Creer la base de donnees

Le back-end peut creer la base automatiquement grace a l'URL JDBC :

```properties
createDatabaseIfNotExist=true
```

Methode manuelle avec phpMyAdmin :

1. Ouvrir `http://localhost/phpmyadmin`.
2. Creer une base appelee `esprit_connect_monitoring`.
3. Importer le fichier `database/esprit_connect_monitoring.sql`.

Methode terminal :

```bash
mysql -u root < database/esprit_connect_monitoring.sql
```

## 3. Lancer le Back-End Spring Boot

Avec IntelliJ IDEA 2025.2.2 :

1. Ouvrir le dossier `backend/`.
2. Attendre l'import Maven.
3. Verifier que le JDK selectionne est Java 17 ou plus.
4. Ouvrir `src/main/java/com/esprit/connect/monitoring/MonitoringApplication.java`.
5. Cliquer sur **Run**.

Avec terminal :

```bash
cd backend
mvn spring-boot:run
```

URL back-end :

```txt
http://localhost:8080
```

Les donnees de demo sont inserees automatiquement si la base est vide.

## 4. Lancer le Front-End Angular

```bash
cd frontend
npm install
npm start
```

URL front-end :

```txt
http://localhost:4200
```

Le front-end appelle le back-end via :

```ts
apiUrl: 'http://localhost:8080/api/monitoring'
```

## Utilisateur connecte de demo

Le projet utilise le header HTTP suivant pour simuler l'utilisateur connecte :

```txt
X-USER-ID: 1
```

Cote Angular, ce header est ajoute automatiquement par `CurrentUserInterceptor`.
Pour tester un autre utilisateur dans le navigateur :

```js
localStorage.setItem('currentUserId', '2')
```

## Endpoints principaux

| Methode | Endpoint | Description |
|---|---|---|
| GET | `/api/monitoring/dashboard` | Dashboard Monitoring |
| GET | `/api/monitoring/users` | Liste des utilisateurs |
| POST | `/api/monitoring/users` | Ajouter un utilisateur |
| PUT | `/api/monitoring/users/{id}` | Modifier un utilisateur |
| DELETE | `/api/monitoring/users/{id}` | Supprimer un utilisateur |
| GET | `/api/monitoring/companies` | Liste des entreprises |
| POST | `/api/monitoring/companies` | Ajouter une entreprise |
| PUT | `/api/monitoring/companies/{id}` | Modifier une entreprise |
| DELETE | `/api/monitoring/companies/{id}` | Supprimer une entreprise |
| GET | `/api/monitoring/industries` | Liste des industries |
| GET | `/api/monitoring/job-functions` | Liste des fonctions |
| GET | `/api/monitoring/mentor-profiles` | Liste des mentors |
| GET | `/api/monitoring/mentor-profiles/suggested` | Mentors suggeres |
| POST | `/api/monitoring/mentor-profiles` | Ajouter un profil mentor |
| PUT | `/api/monitoring/mentor-profiles/{id}` | Modifier un profil mentor |
| DELETE | `/api/monitoring/mentor-profiles/{id}` | Supprimer un profil mentor |
| GET | `/api/monitoring/settings/user/{userId}` | Parametres mentoring d'un utilisateur |
| POST | `/api/monitoring/settings` | Creer les parametres |
| PUT | `/api/monitoring/settings/{id}` | Modifier les parametres |
| GET | `/api/monitoring/requests` | Toutes les demandes |
| GET | `/api/monitoring/requests/sent/{userId}` | Demandes envoyees |
| GET | `/api/monitoring/requests/received/{userId}` | Demandes recues |
| POST | `/api/monitoring/requests` | Envoyer une demande |
| PUT | `/api/monitoring/requests/{id}` | Modifier le statut d'une demande |
| DELETE | `/api/monitoring/requests/{id}` | Supprimer une demande |
| GET | `/api/monitoring/relationships` | Relations de mentoring |
| POST | `/api/monitoring/relationships` | Creer une relation apres acceptation |

## Pages Angular incluses

- `/monitoring/find` : page Find a Mentor conforme aux captures.
- `/monitoring/relationships` : demandes recues/envoyees.
- `/monitoring/settings` : configuration mentoring.
- `/monitoring/mentors` : liste, ajout, modification, suppression des mentors.
- `/monitoring/mentors/:id` : detail mentor.

## Architecture Back-End

```txt
controller -> service -> service.impl -> repository -> entity
dto -> mapper -> common exception
```

Chaque entite principale dispose de : Entity, DTO Request, DTO Response, Mapper, Repository, Service, ServiceImpl et Controller REST.

## Architecture Front-End

```txt
app/core/models
app/core/services
app/core/interceptors
app/features/monitoring/layout
app/features/monitoring/pages
```

L'interface reprend le layout, les cartes, la sidebar, les couleurs et les espacements des captures fournies.
