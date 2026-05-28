import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ModuleNavigationService } from '../../services/module-navigation.service';

type EventsSidebarActive = 'board' | 'post';

@Component({
  selector: 'app-events-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './events-sidebar.component.html'
})
export class EventsSidebarComponent {
  @Input() active: EventsSidebarActive = 'board';

  openMenus: Record<string, boolean> = {};

  constructor(public nav: ModuleNavigationService) {}

  toggleMenu(key: string): void {
    this.openMenus[key] = !this.openMenus[key];
  }

  get isAdmin(): boolean {
    return this.nav.role().toUpperCase() === 'ADMIN';
  }
}
