export const environment = {
  production: false,
  apiUrl: 'http://localhost:8081/api/monitoring',
  wsUrl: 'ws://localhost:8081/ws/monitoring/video-signaling',
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};
