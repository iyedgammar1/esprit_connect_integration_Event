import { Component, HostListener, inject, signal } from '@angular/core';
import { UiI18nService, type UiLang } from '../../core/services/ui-i18n.service';

@Component({
  selector: 'app-lang-switcher',
  templateUrl: './lang-switcher.component.html',
  styleUrl: './lang-switcher.component.scss',
})
export class LangSwitcherComponent {
  protected i18n = inject(UiI18nService);
  langOpen = signal(false);

  toggleLang(): void {
    this.langOpen.update((v) => !v);
  }

  pickLang(lang: UiLang): void {
    this.i18n.setLang(lang);
    this.langOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(ev: MouseEvent): void {
    const el = ev.target as HTMLElement;
    if (!el.closest('.ec-lang')) {
      this.langOpen.set(false);
    }
  }
}
