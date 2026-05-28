export const environment = {
  production: true,
  apiUrl: 'http://localhost:8081/api/monitoring',
  wsUrl: 'ws://localhost:8081/ws/monitoring/video-signaling',
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    // Ajouter ici le vrai serveur TURN de production, par exemple:
    // { urls: 'turn:turn.example.com:3478', username: 'user', credential: 'secret' }
  ]
};
