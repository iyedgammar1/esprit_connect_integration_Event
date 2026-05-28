# Front-End - Esprit Connect Monitoring

## Technologies

- Angular 18
- TypeScript
- CSS responsive sans bibliotheque UI externe
- HttpClient pour communiquer avec Spring Boot

## Lancement

```bash
cd frontend
npm install
npm start
```

Application : `http://localhost:4200`

## Configuration API

Fichier : `src/environments/environment.ts`

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api/monitoring'
};
```

## Routes

- `/monitoring/find`
- `/monitoring/relationships`
- `/monitoring/settings`
- `/monitoring/mentors`
- `/monitoring/mentors/:id`

## Header utilisateur connecte

`CurrentUserInterceptor` ajoute automatiquement :

```txt
X-USER-ID: localStorage.currentUserId || 1
```

Pour changer d'utilisateur :

```js
localStorage.setItem('currentUserId', '2')
```
