import { Component, ElementRef, ViewChild, AfterViewChecked, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AiService, AiMode, AiStatus } from '../../core/services/ai.service';

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
  points?: string[];
  hashtags?: string[];
  time: Date;
}

@Component({
  selector: 'app-ai-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<!-- Floating button -->
<button *ngIf="!open"
        (click)="toggle()"
        class="ai-fab"
        title="Assistant IA Esprit">
  <i class="bi bi-stars"></i>
  <span class="ai-fab-pulse"></span>
</button>

<!-- Side panel -->
<div *ngIf="open" class="ai-panel-overlay" (click)="toggle()"></div>

<div *ngIf="open" class="ai-panel" role="dialog" aria-label="Assistant IA">
  <!-- Header -->
  <div class="ai-panel-header">
    <div class="d-flex align-items-center gap-2">
      <div class="ai-avatar">
        <i class="bi bi-stars"></i>
      </div>
      <div>
        <div style="font-weight:700;font-size:0.95rem;color:#1e293b">Assistant Esprit</div>
        <div *ngIf="aiStatus?.modelReady; else statusOffline" style="font-size:0.7rem;color:#16a34a">
          <span style="display:inline-block;width:6px;height:6px;background:#16a34a;border-radius:50%;margin-right:4px"></span>
          Ollama &bull; {{ aiStatus?.ollamaModel }}
        </div>
        <ng-template #statusOffline>
          <div style="font-size:0.7rem;color:#f59e0b">
            <span style="display:inline-block;width:6px;height:6px;background:#f59e0b;border-radius:50%;margin-right:4px"></span>
            Mode demo (Ollama hors ligne)
          </div>
        </ng-template>
      </div>
    </div>
    <button (click)="toggle()" class="ai-close-btn" title="Fermer">
      <i class="bi bi-x-lg"></i>
    </button>
  </div>

  <!-- Quick actions -->
  <div class="ai-quick-actions">
    <button *ngFor="let a of quickActions"
            (click)="runQuickAction(a.mode)"
            class="ai-quick-btn"
            [style.--ac]="a.color"
            [disabled]="loading">
      <i [class]="a.icon"></i>
      <span>{{ a.label }}</span>
    </button>
  </div>

  <!-- Ollama install banner (shown when model not ready) -->
  <div *ngIf="aiStatus && !aiStatus.modelReady" class="ai-ollama-banner">
    <i class="bi bi-robot" style="font-size:1.2rem"></i>
    <div>
      <div style="font-weight:600;font-size:0.8rem">Activer l'IA locale (Ollama)</div>
      <div style="font-size:0.72rem;color:#92400e;margin-top:2px">
        Lance cette commande dans un terminal pour installer le modèle :
      </div>
      <code class="ai-code-block">{{ aiStatus.pullCommand || 'ollama pull llama3.2:3b' }}</code>
      <div style="font-size:0.7rem;color:#92400e;margin-top:4px">
        En attendant, le mode demo est actif.
      </div>
    </div>
  </div>

  <!-- Messages -->
  <div class="ai-messages" #messagesEl>
    <div *ngFor="let m of messages" class="ai-msg-row" [class.user]="m.role === 'user'">
      <div class="ai-msg-bubble" [class.user-bubble]="m.role === 'user'">
        <div class="ai-msg-text" [innerHTML]="formatText(m.text)"></div>

        <ul *ngIf="m.points && m.points.length" class="ai-points">
          <li *ngFor="let p of m.points">{{ p }}</li>
        </ul>

        <div *ngIf="m.hashtags && m.hashtags.length" class="ai-hashtags">
          <span *ngFor="let h of m.hashtags" class="ai-hashtag">#{{ h }}</span>
        </div>

        <div class="ai-msg-time">
          {{ m.time | date:'HH:mm' }}
          <button *ngIf="m.role === 'ai' && m.text" (click)="copyText(m.text)"
                  class="ai-copy-btn" title="Copier">
            <i class="bi bi-clipboard"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Typing indicator -->
    <div *ngIf="loading" class="ai-msg-row">
      <div class="ai-msg-bubble">
        <div class="ai-typing">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  </div>

  <!-- Active mode hint -->
  <div *ngIf="activeMode && activeMode !== 'chat'" class="ai-mode-hint">
    <i class="bi bi-arrow-return-right me-1"></i>
    Mode : <strong>{{ modeLabel(activeMode) }}</strong>
    <button (click)="activeMode = 'chat'" class="ai-mode-clear">
      <i class="bi bi-x"></i>
    </button>
  </div>

  <!-- Input -->
  <form class="ai-input-bar" (submit)="$event.preventDefault(); send()">
    <textarea [(ngModel)]="userInput"
              name="ai-input"
              [placeholder]="placeholder()"
              (keydown.enter)="onEnter($event)"
              rows="1"
              class="ai-input"
              [disabled]="loading"></textarea>
    <button type="submit"
            class="ai-send-btn"
            [disabled]="!userInput.trim() || loading"
            title="Envoyer">
      <i class="bi bi-send-fill"></i>
    </button>
  </form>
</div>

<style>
.ai-fab {
  position: fixed; bottom: 80px; right: 16px; z-index: 1040;
  width: 56px; height: 56px; border-radius: 50%;
  background: linear-gradient(135deg, #ED1C24, #f97316);
  border: none; color: white; font-size: 1.6rem;
  box-shadow: 0 8px 24px rgba(237,28,36,.4);
  cursor: pointer; transition: transform .2s;
  display: flex; align-items: center; justify-content: center;
}
.ai-fab:hover { transform: scale(1.08); }
.ai-fab-pulse {
  position: absolute; inset: 0; border-radius: 50%;
  background: rgba(237,28,36,.4);
  animation: ai-pulse 2s infinite;
}
@keyframes ai-pulse {
  0% { transform: scale(1); opacity: .7; }
  100% { transform: scale(1.5); opacity: 0; }
}

.ai-panel-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.3);
  z-index: 1045; animation: fadeIn .2s;
}
.ai-panel {
  position: fixed; top: 0; right: 0; bottom: 0;
  width: min(420px, 100vw); background: #fff;
  z-index: 1050; display: flex; flex-direction: column;
  box-shadow: -8px 0 32px rgba(0,0,0,.15);
  animation: slideInRight .25s ease-out;
}
@keyframes fadeIn { from{opacity:0} to{opacity:1} }
@keyframes slideInRight { from{transform:translateX(100%)} to{transform:translateX(0)} }

.ai-panel-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 14px 18px; border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(135deg, #fff 0%, #fef2f2 100%);
}
.ai-avatar {
  width: 38px; height: 38px; border-radius: 50%;
  background: linear-gradient(135deg, #ED1C24, #f97316);
  color: white; display: flex; align-items: center; justify-content: center;
  font-size: 1.1rem;
}
.ai-close-btn {
  width: 32px; height: 32px; border-radius: 50%;
  background: #f1f5f9; border: none; color: #64748b;
  cursor: pointer; transition: background .15s;
}
.ai-close-btn:hover { background: #e2e8f0; }

.ai-quick-actions {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
  padding: 10px 14px; border-bottom: 1px solid #f1f5f9;
}
.ai-quick-btn {
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: 8px 4px; border-radius: 10px;
  border: 1px solid #e2e8f0; background: white;
  color: var(--ac, #475569); font-size: 0.7rem; font-weight: 500;
  cursor: pointer; transition: all .15s;
}
.ai-quick-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--ac, #475569) 10%, white);
  border-color: var(--ac, #475569); transform: translateY(-2px);
}
.ai-quick-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ai-quick-btn i { font-size: 1.1rem; }

.ai-messages {
  flex: 1; overflow-y: auto; padding: 14px;
  background: #f8fafc;
  display: flex; flex-direction: column; gap: 10px;
}
.ai-msg-row { display: flex; }
.ai-msg-row.user { justify-content: flex-end; }
.ai-msg-bubble {
  max-width: 85%; padding: 10px 14px; border-radius: 16px;
  background: white; border: 1px solid #e2e8f0;
  font-size: 0.85rem; line-height: 1.5; color: #1e293b;
  box-shadow: 0 1px 2px rgba(0,0,0,.04);
}
.ai-msg-bubble.user-bubble {
  background: linear-gradient(135deg, #ED1C24, #C61017);
  color: white; border-color: transparent;
}
.ai-msg-text strong { font-weight: 700; }
.ai-msg-text em { font-style: italic; opacity: 0.8; }
.ai-points { margin: 6px 0 0; padding-left: 18px; font-size: 0.82rem; }
.ai-points li { margin-bottom: 3px; }
.ai-hashtags { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px; }
.ai-hashtag {
  background: #f0f9ff; color: #0284c7;
  padding: 2px 8px; border-radius: 20px;
  font-size: 0.72rem; font-weight: 500;
}
.user-bubble .ai-hashtag { background: rgba(255,255,255,.2); color: white; }
.ai-msg-time {
  font-size: 0.65rem; opacity: 0.6; margin-top: 4px;
  display: flex; justify-content: space-between; align-items: center;
}
.ai-copy-btn {
  background: none; border: none; color: inherit; opacity: 0.6;
  cursor: pointer; padding: 2px 4px; font-size: 0.75rem;
}
.ai-copy-btn:hover { opacity: 1; }

.ai-typing { display: flex; gap: 4px; padding: 4px 0; }
.ai-typing span {
  width: 7px; height: 7px; background: #94a3b8; border-radius: 50%;
  animation: ai-bounce 1.4s infinite ease-in-out;
}
.ai-typing span:nth-child(2) { animation-delay: 0.16s; }
.ai-typing span:nth-child(3) { animation-delay: 0.32s; }
@keyframes ai-bounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
}

.ai-mode-hint {
  display: flex; align-items: center; gap: 4px;
  padding: 6px 14px; font-size: 0.72rem; color: #475569;
  background: #fef3c7; border-top: 1px solid #fde68a;
}
.ai-mode-clear {
  margin-left: auto; background: none; border: none;
  color: #475569; cursor: pointer;
}

.ai-input-bar {
  display: flex; gap: 8px; padding: 10px 14px;
  border-top: 1px solid #e2e8f0; background: white;
}
.ai-input {
  flex: 1; resize: none; max-height: 100px;
  padding: 8px 12px; border-radius: 18px;
  border: 1px solid #e2e8f0; font-size: 0.85rem;
  outline: none; transition: border-color .15s;
  font-family: inherit;
}
.ai-input:focus { border-color: #ED1C24; }
.ai-send-btn {
  width: 38px; height: 38px; border-radius: 50%;
  background: #ED1C24; color: white; border: none;
  cursor: pointer; flex-shrink: 0;
  transition: background .15s;
}
.ai-send-btn:hover:not(:disabled) { background: #C61017; }
.ai-send-btn:disabled { background: #cbd5e1; cursor: not-allowed; }

.ai-ollama-banner {
  display: flex; gap: 10px; align-items: flex-start;
  padding: 10px 14px; background: #fffbeb;
  border-bottom: 1px solid #fde68a; color: #92400e;
}
.ai-code-block {
  display: block; margin-top: 4px;
  background: #1e293b; color: #86efac;
  padding: 5px 10px; border-radius: 6px;
  font-size: 0.72rem; font-family: monospace;
  user-select: all;
}
</style>
  `
})
export class AiChatbotComponent implements AfterViewChecked, OnInit {
  @ViewChild('messagesEl') messagesEl!: ElementRef<HTMLDivElement>;

  open = false;
  userInput = '';
  loading = false;
  activeMode: AiMode = 'chat';
  messages: ChatMessage[] = [];
  aiStatus: AiStatus | null = null;
  private scrollPending = false;

  readonly quickActions: { mode: AiMode; label: string; icon: string; color: string }[] = [
    { mode: 'summarize', label: 'Résumer',  icon: 'bi bi-file-text',     color: '#7c3aed' },
    { mode: 'generate',  label: 'Rédiger',  icon: 'bi bi-pencil-square', color: '#ED1C24' },
    { mode: 'improve',   label: 'Corriger', icon: 'bi bi-spellcheck',    color: '#0284c7' },
    { mode: 'hashtags',  label: 'Hashtags', icon: 'bi bi-hash',          color: '#16a34a' },
    { mode: 'career',    label: 'Carrière', icon: 'bi bi-briefcase',     color: '#d97706' },
    { mode: 'reply',     label: 'Réponse',  icon: 'bi bi-reply',         color: '#db2777' },
  ];

  constructor(private ai: AiService) {}

  ngOnInit(): void {
    this.ai.getStatus().subscribe({
      next: s => this.aiStatus = s,
      error: () => this.aiStatus = { provider: 'unknown', ollamaModel: '', modelReady: false }
    });
  }

  toggle(): void {
    this.open = !this.open;
    if (this.open && this.messages.length === 0) {
      const modelInfo = this.aiStatus?.modelReady
        ? `Propulse par **Ollama** (${this.aiStatus.ollamaModel}). `
        : '';
      this.messages.push({
        role: 'ai',
        text: `Bonjour ! Je suis votre assistant Esprit IA. ${modelInfo}Utilisez les **boutons rapides** ci-dessus ou tapez votre message.`,
        time: new Date()
      });
    }
  }

  ngAfterViewChecked(): void {
    if (this.scrollPending && this.messagesEl) {
      this.messagesEl.nativeElement.scrollTop = this.messagesEl.nativeElement.scrollHeight;
      this.scrollPending = false;
    }
  }

  runQuickAction(mode: AiMode): void {
    this.activeMode = mode;
    this.userInput = '';
    // Add a hint message
    this.messages.push({
      role: 'ai',
      text: this.quickActionHint(mode),
      time: new Date()
    });
    this.scrollPending = true;
  }

  private quickActionHint(mode: AiMode): string {
    return {
      summarize: '📝 **Résumer** — Collez le texte ou l\'article à résumer.',
      generate:  '✍️ **Rédiger** — Donnez-moi le sujet et je rédige un post pour vous.',
      improve:   '🔤 **Corriger** — Collez votre texte, je l\'améliore.',
      hashtags:  '# **Hashtags** — Collez votre contenu, je suggère des hashtags.',
      career:    '💼 **Carrière** — Posez votre question (stage, CV, entretien, spécialisation...)',
      reply:     '💬 **Réponse** — Collez le commentaire auquel répondre.',
      translate: '🌐 **Traduire** — Collez le texte à traduire.',
      chat:      ''
    }[mode];
  }

  placeholder(): string {
    return {
      summarize: 'Collez l\'article à résumer…',
      generate:  'Ex: mon projet Angular avec Spring Boot',
      improve:   'Collez votre texte à corriger…',
      hashtags:  'Collez le contenu de votre post…',
      career:    'Ex: comment décrocher un stage en data ?',
      reply:     'Collez le commentaire…',
      translate: 'Collez le texte à traduire…',
      chat:      'Tapez votre message…'
    }[this.activeMode];
  }

  modeLabel(mode: AiMode): string {
    return this.quickActions.find(a => a.mode === mode)?.label ?? 'Chat';
  }

  onEnter(e: Event): void {
    const ev = e as KeyboardEvent;
    if (!ev.shiftKey) { ev.preventDefault(); this.send(); }
  }

  send(): void {
    const input = this.userInput.trim();
    if (!input || this.loading) return;

    this.messages.push({ role: 'user', text: input, time: new Date() });
    this.userInput = '';
    this.loading = true;
    this.scrollPending = true;

    this.ai.ask(this.activeMode, input).subscribe({
      next: ans => {
        this.messages.push({
          role: 'ai',
          text: ans.text,
          points: ans.points,
          hashtags: ans.hashtags,
          time: new Date()
        });
        this.loading = false;
        this.scrollPending = true;
      },
      error: () => {
        this.messages.push({
          role: 'ai',
          text: '⚠️ Désolé, une erreur est survenue. Réessayez dans un instant.',
          time: new Date()
        });
        this.loading = false;
        this.scrollPending = true;
      }
    });
  }

  /** Light markdown: **bold**, *italic*, line breaks */
  formatText(text: string): string {
    if (!text) return '';
    const esc = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return esc
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br>');
  }

  copyText(text: string): void {
    const plain = text.replace(/\*\*/g, '').replace(/\*/g, '');
    navigator.clipboard?.writeText(plain).catch(() => {});
  }
}
