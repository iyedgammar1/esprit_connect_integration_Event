import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import { Router } from '@angular/router';
import { LocationService } from '../../../../core/services/location.service';
import { MapLocationClusterResponse, MentorMapItemResponse } from '../../../../core/models/monitoring.models';

declare const L: any;

const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> — <a href="https://openstreetmap.fr">OSM France</a>';

const USER_PLUS_MARKER_SVG = `
<svg class="user-plus-svg" viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <text x="4" y="34" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" fill="#111">+</text>
  <g transform="translate(20, 6)">
    <circle cx="22" cy="11" r="6.5" fill="#111" opacity="0.28"/>
    <path d="M14 34c0-6.5 3.5-11.5 12-11.5s12 5 12 11.5v5H14z" fill="#111" opacity="0.28"/>
    <circle cx="14" cy="12" r="7" fill="#111"/>
    <path d="M4 36c0-8 4.5-14 14-14s14 6 14 14v6H4z" fill="#111"/>
  </g>
</svg>`;

@Component({
  selector: 'app-mentors-area-map',
  templateUrl: './mentors-area-map.component.html',
  styleUrls: ['./mentors-area-map.component.css']
})
export class MentorsAreaMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapHost') mapHost?: ElementRef<HTMLDivElement>;
  @Input() clusters: MapLocationClusterResponse[] = [];
  @Input() centerLat = 36.8065;
  @Input() centerLng = 10.1815;
  @Input() zoom = 12;
  @Input() compact = false;
  @Input() pickerMode = false;
  @Input() pickerLat?: number;
  @Input() pickerLng?: number;
  @Output() pickerChange = new EventEmitter<{ latitude: number; longitude: number }>();

  selectedCluster?: MapLocationClusterResponse;
  showMentorList = false;
  selectedLocation?: MapLocationClusterResponse;
  showLocationInfo = false;

  private map?: any;
  private tileLayer?: any;
  private markerLayer?: any;
  private pickerMarker?: any;
  private resizeObserver?: ResizeObserver;
  private invalidateTimers: ReturnType<typeof window.setTimeout>[] = [];

  constructor(
    private locationService: LocationService,
    private router: Router,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {}

  ngAfterViewInit(): void {
    // ─── Diagnostic log ─────────────────────────────────────────────────────
    // Measure the host before anything has been deferred. If offsetWidth is 0
    // here, the container truly hasn't been laid out by the browser yet.
    const hostEl = this.mapHost?.nativeElement;
    if (hostEl) {
      console.log('[MentorsMap] ngAfterViewInit – pre-RAF host rect:',
        hostEl.getBoundingClientRect());
      console.log('[MentorsMap] ngAfterViewInit – pre-RAF offsetW×H:',
        hostEl.offsetWidth, '×', hostEl.offsetHeight);
    }
    // ────────────────────────────────────────────────────────────────────────

    // Defer Leaflet initialization to the next animation frame.
    //
    // ngAfterViewInit fires during Angular's synchronous CD cycle — DOM nodes
    // exist but the browser has NOT yet completed its layout pass for the
    // current frame. That means CSS grid/flex column widths are not yet
    // reflected in offsetWidth. Leaflet reads offsetWidth during L.map() and
    // if it gets 0 (or a stale value) it calculates the wrong tile grid and
    // either requests no tiles or requests too few tiles for a tiny viewport.
    //
    // requestAnimationFrame fires at the START of the next rendering frame,
    // AFTER the browser has applied all pending CSS and computed final layout.
    // At that point offsetWidth is guaranteed to be the real rendered size.
    window.requestAnimationFrame(() => {
      this.initMap();
      this.renderMarkers();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.map && (changes['clusters'] || changes['centerLat'] || changes['centerLng'])) {
      this.ensureTileLayer();
      this.renderMarkers();
      if (changes['centerLat'] || changes['centerLng']) {
        this.map.setView([this.centerLat, this.centerLng], this.zoom);
      }
      this.scheduleInvalidateSize();
    }
    if (this.map && this.pickerMode && (changes['pickerLat'] || changes['pickerLng'])) {
      this.ensureTileLayer();
      this.renderPickerMarker();
      this.scheduleInvalidateSize();
    }
  }

  ngOnDestroy(): void {
    this.invalidateTimers.forEach(id => window.clearTimeout(id));
    this.resizeObserver?.disconnect();
    this.map?.remove();
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  closeMentorList(): void {
    this.showMentorList = false;
    this.selectedCluster = undefined;
    this.cdr.markForCheck();
  }

  closeLocationInfo(): void {
    this.showLocationInfo = false;
    this.selectedLocation = undefined;
    this.cdr.markForCheck();
  }

  openGoogleMaps(cluster: MapLocationClusterResponse): void {
    window.open(
      this.locationService.googleMapsUrl(cluster.latitude, cluster.longitude, this.formatLocationAddress(cluster)),
      '_blank',
      'noopener'
    );
  }

  viewProfile(mentor: MentorMapItemResponse): void {
    if (mentor.mentorProfileId) {
      this.router.navigate(['/monitoring/mentors', mentor.mentorProfileId]);
      return;
    }
    this.router.navigate(['/monitoring/profile', mentor.userId]);
  }

  openLocationFromList(): void {
    if (!this.selectedCluster) {
      return;
    }
    this.showMentorList = false;
    this.openGoogleMaps(this.selectedCluster);
    this.cdr.markForCheck();
  }

  openLocationFromInfo(): void {
    if (!this.selectedLocation) {
      return;
    }
    this.openGoogleMaps(this.selectedLocation);
  }

  formatLocationAddress(cluster: MapLocationClusterResponse): string {
    if (cluster.locationAddress?.trim()) {
      return cluster.locationAddress.trim();
    }
    const parts = [cluster.locationCity, cluster.locationCountry]
      .map(value => value?.trim())
      .filter((value): value is string => !!value);
    return parts.length ? parts.join(', ') : 'Adresse non renseignee';
  }

  private initMap(): void {
    // Guard: never initialize twice on the same element.
    if (!this.mapHost || typeof L === 'undefined' || this.map) {
      return;
    }

    const el = this.mapHost.nativeElement;

    // ─── Diagnostic logs (inside RAF — dimensions must be final here) ────────
    console.log('[MentorsMap] initMap – host rect:', el.getBoundingClientRect());
    console.log('[MentorsMap] initMap – host offsetW×H:', el.offsetWidth, '×', el.offsetHeight);
    // ────────────────────────────────────────────────────────────────────────

    this.map = L.map(el, {
      zoomControl: false,
      attributionControl: !this.compact,
      closePopupOnClick: false
    }).setView([this.centerLat, this.centerLng], this.zoom);

    console.log('[MentorsMap] post-setView – leaflet size:', this.map.getSize());
    console.log('[MentorsMap] post-setView – container rect:', this.map.getContainer()?.getBoundingClientRect());
    console.log('[MentorsMap] post-setView – center:', this.map.getCenter(), 'zoom:', this.map.getZoom());

    this.ensureTileLayer();

    if (!this.pickerMode) {
      this.map.on('click', () => {
        this.ngZone.run(() => {
          this.closeMentorList();
          this.closeLocationInfo();
        });
      });
    }

    if (this.pickerMode) {
      this.map.on('click', (event: any) => {
        const latitude = event.latlng.lat;
        const longitude = event.latlng.lng;
        this.pickerChange.emit({ latitude, longitude });
        this.pickerLat = latitude;
        this.pickerLng = longitude;
        this.renderPickerMarker();
      });
      this.renderPickerMarker();
    }

    this.setupResizeObserver();

    // One final invalidateSize in the NEXT frame: covers any micro-adjustments
    // (scrollbars appearing, parent padding finalising) that happen in the
    // same frame as initMap. This is different from the staggered-timer
    // approach — we run exactly once, at a known-good moment.
    window.requestAnimationFrame(() => {
      if (this.map) {
        this.map.invalidateSize({ animate: false });
        console.log('[MentorsMap] post-invalidateSize – leaflet size:', this.map.getSize());
        console.log('[MentorsMap] post-invalidateSize – container rect:', this.map.getContainer()?.getBoundingClientRect());
      }
    });
  }

  /**
   * Trigger invalidateSize after an input/data change.
   * One RAF covers the next layout frame; one 300 ms timer covers async
   * cases (e.g. a parent panel that animates open, or a route transition).
   */
  private scheduleInvalidateSize(): void {
    this.invalidateTimers.forEach(id => window.clearTimeout(id));
    this.invalidateTimers = [];

    window.requestAnimationFrame(() => {
      if (this.map) {
        this.map.invalidateSize({ animate: false });
      }
    });

    this.invalidateTimers.push(
      window.setTimeout(() => {
        if (this.map) {
          this.map.invalidateSize({ animate: false });
        }
      }, 300)
    );
  }

  /**
   * Watch the container element with ResizeObserver.
   * Fires whenever the browser changes the container's dimensions
   * (CSS grid/flex re-layout, parent panel expand, tab switch, etc.).
   */
  private setupResizeObserver(): void {
    const el = this.mapHost?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => {
      if (this.map) {
        this.map.invalidateSize({ animate: false });
      }
    });
    this.resizeObserver.observe(el);
  }

  private renderMarkers(): void {
    if (!this.map || this.pickerMode) {
      return;
    }
    this.ensureTileLayer();
    if (this.markerLayer) {
      this.markerLayer.clearLayers();
    } else {
      this.markerLayer = L.layerGroup().addTo(this.map);
    }

    this.clusters.forEach(cluster => {
      const label = this.escapeHtml(cluster.locationLabel || 'Emplacement');
      const icon = L.divIcon({
        className: 'mentor-cluster-marker',
        html:
          '<div class="map-marker-root">' +
          '<button type="button" class="marker-user-plus" aria-label="Voir les mentors">' +
          USER_PLUS_MARKER_SVG +
          '</button>' +
          '<button type="button" class="marker-place-label">' + label + '</button>' +
          '</div>',
        iconSize: [56, 72],
        iconAnchor: [28, 56],
        popupAnchor: [0, -58]
      });

      const marker = L.marker([cluster.latitude, cluster.longitude], {
        icon,
        interactive: true,
        riseOnHover: true
      });

      marker.on('add', () => {
        const root = marker.getElement() as HTMLElement | null;
        if (!root) {
          return;
        }
        L.DomEvent.disableClickPropagation(root);
        L.DomEvent.disableScrollPropagation(root);

        const handlePlusClick = (domEvent: Event) => {
          domEvent.preventDefault();
          domEvent.stopPropagation();
          this.ngZone.run(() => this.openMentorList(cluster));
        };
        const handleLocationClick = (domEvent: Event) => {
          domEvent.preventDefault();
          domEvent.stopPropagation();
          this.ngZone.run(() => this.openLocationInfoCard(cluster));
        };

        const plusBtn = root.querySelector('.marker-user-plus');
        const labelBtn = root.querySelector('.marker-place-label');
        plusBtn?.addEventListener('click', handlePlusClick);
        labelBtn?.addEventListener('click', handleLocationClick);
        root.addEventListener('click', (domEvent: Event) => {
          const target = domEvent.target as HTMLElement | null;
          if (target?.closest('.marker-user-plus')) {
            return;
          }
          if (target?.closest('.marker-place-label')) {
            return;
          }
          handleLocationClick(domEvent);
        });
      });
      marker.addTo(this.markerLayer);
    });

    if (this.clusters.length === 1) {
      this.map.setView([this.clusters[0].latitude, this.clusters[0].longitude], 13);
    } else if (this.clusters.length > 1) {
      const bounds = L.latLngBounds(this.clusters.map(c => [c.latitude, c.longitude]));
      this.map.fitBounds(bounds, { padding: [30, 30], maxZoom: 13 });
    }
  }

  private openMentorList(cluster: MapLocationClusterResponse): void {
    this.closeLocationInfo();
    this.selectedCluster = cluster;
    this.showMentorList = true;
    this.map?.panTo([cluster.latitude, cluster.longitude]);
    this.cdr.detectChanges();
  }

  private openLocationInfoCard(cluster: MapLocationClusterResponse): void {
    this.closeMentorList();
    this.selectedLocation = cluster;
    this.showLocationInfo = true;
    this.map?.panTo([cluster.latitude, cluster.longitude]);
    this.cdr.detectChanges();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private renderPickerMarker(): void {
    if (!this.map || this.pickerLat == null || this.pickerLng == null) {
      return;
    }
    this.ensureTileLayer();
    if (this.pickerMarker) {
      this.pickerMarker.setLatLng([this.pickerLat, this.pickerLng]);
      this.map.setView([this.pickerLat, this.pickerLng], this.map.getZoom() || 14);
      return;
    }
    const icon = L.divIcon({
      className: 'mentor-picker-marker',
      html: '<span class="picker-dot"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    this.pickerMarker = L.marker([this.pickerLat, this.pickerLng], { icon, draggable: true }).addTo(this.map);
    this.pickerMarker.on('dragend', () => {
      const position = this.pickerMarker.getLatLng();
      this.pickerChange.emit({ latitude: position.lat, longitude: position.lng });
    });
    this.map.setView([this.pickerLat, this.pickerLng], 14);
  }

  private ensureTileLayer(): void {
    if (!this.map || typeof L === 'undefined') {
      return;
    }
    if (!this.tileLayer) {
      this.tileLayer = L.tileLayer(OSM_TILE_URL, {
        maxZoom: 19,
        opacity: 1,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      });
    }
    if (!this.map.hasLayer(this.tileLayer)) {
      this.tileLayer.addTo(this.map);
    }
    this.tileLayer.bringToBack?.();
  }
}
