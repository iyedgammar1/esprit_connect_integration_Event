import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AiChatService, AiMessage } from '../../../core/services/ai-chat.service';
import { AuthService } from '../../../core/services/auth.service';

const STORAGE_KEY = 'esprit_ai_chat_history';
const MAX_HISTORY = 20;

@Component({
  selector: 'app-ai-chat-sidebar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ai-chat-sidebar.component.html',
  styleUrl: './ai-chat-sidebar.component.scss',
})
export class AiChatSidebarComponent {
  private readonly api = inject(AiChatService);
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;

  readonly messages = signal<AiMessage[]>(this.loadHistory());
  readonly input = signal('');
  readonly sending = signal(false);
  readonly demoMode = signal(false);
  readonly collapsed = signal(false);

  readonly suggestionChips = computed(() => [
    'I am a Computer Science student — which company should I pick for my PFE?',
    'Recommend folders related to telecom / 5G.',
    'Show me PFE Books about Machine Learning.',
    'I am interested in cybersecurity — any recommendations?',
  ]);

  @ViewChild('thread') threadRef?: ElementRef<HTMLDivElement>;

  toggle(): void {
    this.collapsed.update((v) => !v);
  }

  pickSuggestion(s: string): void {
    this.input.set(s);
  }

  /** Enter sends, Shift+Enter inserts a newline. */
  onEnter(ev: Event): void {
    const ke = ev as KeyboardEvent;
    if (ke.shiftKey) return;
    ev.preventDefault();
    this.send();
  }

  clear(): void {
    this.messages.set([]);
    this.demoMode.set(false);
    this.persist();
  }

  send(): void {
    const text = this.input().trim();
    if (!text || this.sending()) return;

    const newUserMsg: AiMessage = { role: 'user', content: text };
    const next = [...this.messages(), newUserMsg];
    this.messages.set(next);
    this.input.set('');
    this.sending.set(true);
    this.scrollToBottom();
    this.persist();

    // Send the last 10 turns as history (excluding the just-sent message)
    const history = next.slice(0, -1).slice(-10);

    this.api.chat({ message: text, history }).subscribe({
      next: (res) => {
        this.demoMode.set(!!res.demoMode);
        this.messages.update((m) => [...m, { role: 'assistant', content: res.reply }]);
        this.sending.set(false);
        this.scrollToBottom();
        this.persist();
      },
      error: (err) => {
        const msg =
          err?.error?.message ??
          err?.error?.error ??
          err?.message ??
          'Sorry, the assistant is unreachable. Please try again.';
        this.messages.update((m) => [
          ...m,
          { role: 'assistant', content: `⚠️ ${msg}` },
        ]);
        this.sending.set(false);
        this.scrollToBottom();
        this.persist();
      },
    });
  }

  private scrollToBottom(): void {
    queueMicrotask(() => {
      const el = this.threadRef?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  private loadHistory(): AiMessage[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as AiMessage[];
      return Array.isArray(parsed) ? parsed.slice(-MAX_HISTORY) : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.messages().slice(-MAX_HISTORY)));
    } catch {
      /* quota errors ignored */
    }
  }
}
