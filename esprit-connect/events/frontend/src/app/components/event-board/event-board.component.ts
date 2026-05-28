import { Component, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EvenementService } from '../../services/evenement.service';
import { ModuleNavigationService } from '../../services/module-navigation.service';
import { Evenement } from '../../models/evenement.model';
import { EventsSidebarComponent } from '../events-sidebar/events-sidebar.component';
import * as L from 'leaflet';

@Component({
  selector: 'app-event-board',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, EventsSidebarComponent],
  templateUrl: './event-board.component.html',
  styleUrls: ['./event-board.component.css']
})
export class EventBoardComponent implements OnInit, AfterViewInit, OnDestroy {
  evenements: Evenement[] = [];
  loading = true;
  error = '';
  currentMonth = new Date();
  calendarDays: (number | null)[] = [];
  today = new Date();

  readonly eventColors = ['#e53e3e', '#3182ce', '#38a169', '#d69e2e', '#805ad5', '#dd6b20', '#319795', '#e91e8c'];
  eventsByDay: Map<string, { ev: Evenement; color: string }[]> = new Map();
  selectedDay: number | null = null;
  hoveredDay: number | null = null;

  // Map
  private leafletMap: L.Map | null = null;
  private searchMarker: L.Marker | null = null;
  private eventMarkers: L.CircleMarker[] = [];
  private geocodeCache = new Map<string, [number, number] | null>();
  private mapReady = false;
  private eventsReadyForMap = false;
  searchQuery = '';
  isSearching = false;
  mapError = '';

  constructor(private evenementService: EvenementService, public nav: ModuleNavigationService) {}

  ngOnInit(): void {
    this.loadEvenements();
    this.buildCalendar();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.initMap();
      this.mapReady = true;
      if (this.eventsReadyForMap) {
        this.addEventMarkersToMap();
      }
    }, 200);
  }

  ngOnDestroy(): void {
    if (this.leafletMap) {
      this.leafletMap.remove();
      this.leafletMap = null;
    }
  }

  loadEvenements(): void {
    this.loading = true;
    this.evenementService.getAllEvenements().subscribe({
      next: (data) => {
        this.evenements = data;
        this.loading = false;
        this.buildEventsByDay();
        this.eventsReadyForMap = true;
        if (this.mapReady) {
          this.addEventMarkersToMap();
        }
      },
      error: () => { this.error = 'Impossible de charger les événements.'; this.loading = false; }
    });
  }

  deleteEvenement(id: number): void {
    if (confirm('Supprimer cet événement et toutes ses inscriptions ?')) {
      this.evenementService.deleteEvenement(id).subscribe({
        next: () => this.loadEvenements(),
        error: () => alert('Erreur lors de la suppression.')
      });
    }
  }

  buildCalendar(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    this.calendarDays = [...Array(offset).fill(null), ...Array.from({length: daysInMonth}, (_, i) => i + 1)];
  }

  prevMonth(): void {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() - 1, 1);
    this.selectedDay = null;
    this.buildCalendar();
    this.buildEventsByDay();
  }

  nextMonth(): void {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + 1, 1);
    this.selectedDay = null;
    this.buildCalendar();
    this.buildEventsByDay();
  }

  isToday(day: number | null): boolean {
    if (!day) return false;
    return day === this.today.getDate()
      && this.currentMonth.getMonth() === this.today.getMonth()
      && this.currentMonth.getFullYear() === this.today.getFullYear();
  }

  get monthLabel(): string {
    return this.currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  formatTime(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  getRegistrationLabel(option: string | undefined): string {
    switch (option) {
      case 'INTERNAL_RSVP': return 'Internal RSVP';
      case 'EXTERNAL_URL': return 'External URL';
      case 'EMBEDDED_FORM': return 'Embedded Form';
      default: return option || '';
    }
  }

  buildEventsByDay(): void {
    const map = new Map<string, { ev: Evenement; color: string }[]>();
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      const evs = this.evenements
        .map((ev, idx) => ({ ev, color: this.eventColors[idx % this.eventColors.length] }))
        .filter(({ ev }) => {
          const start = new Date(ev.startDate);
          const end = new Date(ev.endDate);
          const s = new Date(start.getFullYear(), start.getMonth(), start.getDate());
          const e = new Date(end.getFullYear(), end.getMonth(), end.getDate());
          return cellDate >= s && cellDate <= e;
        });
      if (evs.length > 0) {
        map.set(`${year}-${month}-${day}`, evs);
      }
    }
    this.eventsByDay = map;
  }

  getDayEvents(day: number | null): { ev: Evenement; color: string }[] {
    if (!day) return [];
    const key = `${this.currentMonth.getFullYear()}-${this.currentMonth.getMonth()}-${day}`;
    return this.eventsByDay.get(key) ?? [];
  }

  selectDay(day: number | null): void {
    if (!day) return;
    this.selectedDay = this.selectedDay === day ? null : day;
  }

  get selectedDayEvents(): { ev: Evenement; color: string }[] {
    return this.selectedDay ? this.getDayEvents(this.selectedDay) : [];
  }

  get selectedDayLabel(): string {
    if (!this.selectedDay) return '';
    const d = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), this.selectedDay);
    return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  // ---- Leaflet Map ----
  private initMap(): void {
    const el = document.getElementById('event-map');
    if (!el || this.leafletMap) return;

    // Fix default marker icon paths for webpack/Angular
    const defaultIcon = L.icon({
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
    });
    L.Marker.prototype.options.icon = defaultIcon;

    this.leafletMap = L.map('event-map', { center: [33.8869, 9.5375], zoom: 6, zoomControl: true });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(this.leafletMap);
  }

  async searchLocation(): Promise<void> {
    const q = this.searchQuery.trim();
    if (!q || !this.leafletMap) return;
    this.isSearching = true;
    this.mapError = '';
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`,
        { headers: { 'Accept': 'application/json' } }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        this.leafletMap.flyTo([lat, lon], 12, { duration: 1.5 });

        if (this.searchMarker) { this.leafletMap.removeLayer(this.searchMarker); }

        const pinIcon = L.divIcon({
          html: `<div style="background:#e53e3e;width:16px;height:16px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
          className: '', iconSize: [16, 16], iconAnchor: [8, 8]
        });
        this.searchMarker = L.marker([lat, lon], { icon: pinIcon }).addTo(this.leafletMap);
        this.searchMarker.bindPopup(`<b>${data[0].display_name}</b>`).openPopup();
      } else {
        this.mapError = 'Location not found.';
      }
    } catch {
      this.mapError = 'Search failed, check your connection.';
    } finally {
      this.isSearching = false;
    }
  }

  private async addEventMarkersToMap(): Promise<void> {
    if (!this.leafletMap) return;
    this.eventMarkers.forEach(m => m.remove());
    this.eventMarkers = [];

    const eventsWithLocation = this.evenements.filter(ev => ev.location?.trim());
    for (let i = 0; i < eventsWithLocation.length; i++) {
      if (!this.leafletMap) break;
      const ev = eventsWithLocation[i];
      const color = this.eventColors[this.evenements.indexOf(ev) % this.eventColors.length];
      if (i > 0) await new Promise(r => setTimeout(r, 1100)); // Nominatim 1 req/sec

      const coords = await this.geocodeLocation(ev.location!);
      if (coords && this.leafletMap) {
        const marker = L.circleMarker(coords, {
          radius: 9, fillColor: color, color: '#fff', weight: 2, fillOpacity: 0.9
        }).addTo(this.leafletMap);
        marker.bindPopup(
          `<div style="min-width:150px">
            <b style="font-size:13px">${ev.name}</b><br/>
            <span style="font-size:11px;color:#666">📍 ${ev.location}</span><br/>
            <span style="font-size:11px;color:#666">📅 ${this.formatDate(ev.startDate)}</span>
          </div>`
        );
        this.eventMarkers.push(marker);
      }
    }
  }

  private async geocodeLocation(location: string): Promise<[number, number] | null> {
    if (this.geocodeCache.has(location)) return this.geocodeCache.get(location)!;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(location)}&format=json&limit=1`,
        { headers: { 'Accept': 'application/json' } }
      );
      const data = await res.json();
      const coords: [number, number] | null = data?.length > 0
        ? [parseFloat(data[0].lat), parseFloat(data[0].lon)] : null;
      this.geocodeCache.set(location, coords);
      return coords;
    } catch { return null; }
  }
}
