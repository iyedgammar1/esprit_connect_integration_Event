# Gestion Événements — Full Stack

## Architecture
```
backend/   → Spring Boot (port 8088)
frontend/  → Angular 17 (port 4200)
```

---

## 🚀 Lancer le Backend (Spring Boot)

1. Ouvrir `GestionEvenements/` dans IntelliJ IDEA
2. Vérifier `application.properties` :
   - port : `8088`
   - context-path : `/GestionEvenement`
   - database : `GestionEvenement` (MySQL)
3. Run `GestionEvenementsApplication`
4. Swagger : http://localhost:8088/GestionEvenement/swagger-ui.html

**URLs API :**
```
GET    /api/evenements/retrieve-all
GET    /api/evenements/upcoming
GET    /api/evenements/retrieve/{id}
POST   /api/evenements/add
PUT    /api/evenements/update/{id}
DELETE /api/evenements/delete/{id}

POST   /api/inscriptions/inscrire
GET    /api/inscriptions/retrieve-all
GET    /api/inscriptions/by-evenement/{id}
DELETE /api/inscriptions/annuler/{id}
```

---

## 🖥️ Lancer le Frontend (Angular)

```bash
cd events-frontend
npm install
ng serve
```

Ouvrir : http://localhost:4200

**Pages :**
- `/events`        → Event Board (liste + calendrier)
- `/events/post`   → Créer un événement
- `/events/edit/1` → Modifier l'événement id=1
- `/events/1`      → Détail + RSVP + liste participants

---

## Structure Angular
```
src/app/
├── models/
│   └── evenement.model.ts       → interfaces Evenement, Inscription, InscriptionDTO
├── services/
│   └── evenement.service.ts     → appels HTTP vers le backend
└── components/
    ├── event-board/             → liste des événements + calendrier
    ├── post-event/              → formulaire créer/modifier
    └── event-detail/            → détail + RSVP + participants
```
