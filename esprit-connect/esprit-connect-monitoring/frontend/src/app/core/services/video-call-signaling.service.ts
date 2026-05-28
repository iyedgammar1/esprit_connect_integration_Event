import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PresenceStatus } from '../models/monitoring.models';

export type SignalingMessageType =
  | 'SDP_OFFER'
  | 'SDP_ANSWER'
  | 'ICE_CANDIDATE'
  | 'CALL_ACCEPTED'
  | 'CALL_DECLINED'
  | 'CALL_ENDED'
  | 'PRESENCE_UPDATE'
  | 'TYPING_STARTED'
  | 'TYPING_STOPPED'
  | 'HEARTBEAT';

export interface SignalingMessage {
  type: SignalingMessageType;
  callId?: number;
  fromUserId: number;
  toUserId?: number;
  payload?: Record<string, unknown>;
}

export interface PresenceRealtimeEvent {
  userId: number;
  status: PresenceStatus;
}

export interface TypingRealtimeEvent {
  fromUserId: number;
  toUserId?: number;
  isTyping: boolean;
}

@Injectable({ providedIn: 'root' })
export class VideoCallSignalingService implements OnDestroy {
  private socket?: WebSocket;
  private userId?: number;
  private reconnectTimer?: ReturnType<typeof window.setTimeout>;
  private heartbeatTimer?: ReturnType<typeof window.setInterval>;
  private reconnectAttempt = 0;
  private readonly outgoingQueue: string[] = [];
  private readonly messageSubject = new Subject<SignalingMessage>();
  private readonly presenceSubject = new Subject<PresenceRealtimeEvent>();
  private readonly typingSubject = new Subject<TypingRealtimeEvent>();
  readonly messages$ = this.messageSubject.asObservable();
  readonly presence$ = this.presenceSubject.asObservable();
  readonly typing$ = this.typingSubject.asObservable();

  constructor(private zone: NgZone) {}

  ngOnDestroy(): void {
    this.disconnect();
  }

  connect(userId: number): void {
    if (this.userId === userId && this.socket?.readyState === WebSocket.OPEN) {
      return;
    }
    this.disconnect(false);
    this.userId = userId;
    const url = `${environment.wsUrl}?userId=${userId}`;
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      if (this.reconnectTimer) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = undefined;
      }
      this.reconnectAttempt = 0;
      this.startHeartbeat();
      this.flushQueue();
    };

    this.socket.onmessage = event => {
      this.zone.run(() => {
        try {
          const message = JSON.parse(String(event.data)) as SignalingMessage;
          if (!message?.type) {
            return;
          }
          if (message.type === 'PRESENCE_UPDATE') {
            const userId = Number(message.payload?.['userId'] ?? message.fromUserId);
            const status = String(message.payload?.['status'] || 'OFFLINE') as PresenceStatus;
            if (Number.isFinite(userId)) {
              this.presenceSubject.next({ userId, status });
            }
            return;
          }
          if (message.type === 'HEARTBEAT') {
            return;
          }
          if (message.type === 'TYPING_STARTED' || message.type === 'TYPING_STOPPED') {
            this.typingSubject.next({
              fromUserId: message.fromUserId,
              toUserId: message.toUserId,
              isTyping: message.type === 'TYPING_STARTED'
            });
            return;
          }
          if (message.callId) {
            this.messageSubject.next(message);
          }
        } catch {
          // Ignore malformed signaling payloads.
        }
      });
    };

    this.socket.onclose = () => {
      this.stopHeartbeat();
      if (this.userId) {
        this.scheduleReconnect();
      }
    };

    this.socket.onerror = () => {
      this.socket?.close();
    };
  }

  disconnect(clearUser = true): void {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }
    this.stopHeartbeat();
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = undefined;
    }
    if (clearUser) {
      this.userId = undefined;
      this.reconnectAttempt = 0;
    }
  }

  send(message: SignalingMessage): void {
    this.sendRaw(JSON.stringify(message));
  }

  sendPresence(status: PresenceStatus): void {
    if (!this.userId) {
      return;
    }
    this.sendRaw(JSON.stringify({
      type: 'PRESENCE_UPDATE',
      fromUserId: this.userId,
      payload: { userId: this.userId, status }
    }));
  }

  sendTyping(toUserId: number, isTyping: boolean): void {
    if (!this.userId || !toUserId) {
      return;
    }
    this.sendRaw(JSON.stringify({
      type: isTyping ? 'TYPING_STARTED' : 'TYPING_STOPPED',
      fromUserId: this.userId,
      toUserId,
      payload: { isTyping }
    }));
  }

  private sendRaw(payload: string, queueWhenDisconnected = true): void {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      if (queueWhenDisconnected && this.outgoingQueue.length < 60) {
        this.outgoingQueue.push(payload);
      }
      return;
    }
    this.socket.send(payload);
  }

  private flushQueue(): void {
    while (this.outgoingQueue.length && this.socket?.readyState === WebSocket.OPEN) {
      const payload = this.outgoingQueue.shift();
      if (payload) {
        this.socket.send(payload);
      }
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || !this.userId) {
      return;
    }
    const delay = Math.min(30000, 1000 * (2 ** this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = undefined;
      if (this.userId) {
        this.connect(this.userId);
      }
    }, delay);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.userId) {
        return;
      }
      this.sendRaw(JSON.stringify({
        type: 'HEARTBEAT',
        fromUserId: this.userId,
        payload: { at: Date.now() }
      }), false);
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = undefined;
    }
  }
}
