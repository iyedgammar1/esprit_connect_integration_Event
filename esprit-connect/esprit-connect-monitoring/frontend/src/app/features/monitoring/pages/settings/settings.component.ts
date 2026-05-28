import { Component, OnDestroy, OnInit } from '@angular/core';
import { SettingsService } from '../../../../core/services/settings.service';
import { LocationService } from '../../../../core/services/location.service';
import { UserService } from '../../../../core/services/user.service';
import { AuthService } from '../../../../core/services/auth.service';
import {
  GeocodingResult,
  HelpOption,
  MentoringGoal,
  MentoringSettingsRequest,
  MentoringSettingsResponse,
  UserLocationRequest
} from '../../../../core/models/monitoring.models';

const MAX_MENTEES = 1;
const MIN_MENTEES = 0;

interface LocationForm {
  locationLabel: string;
  locationAddress: string;
  locationCity: string;
  locationCountry: string;
  locationLatitude?: number;
  locationLongitude?: number;
}

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit, OnDestroy {
  currentUserId = 1;

  /* ---------- loading / saving states ---------- */
  loading = false;
  savingLimit = false;
  savingSettings = false;

  /* ---------- mentee limit ---------- */
  limitMessage = '';
  limitError = '';

  /* ---------- mentorship settings ---------- */
  settingsMessage = '';
  settingsError = '';

  /* ---------- location ---------- */
  locationMessage = '';
  locationError = '';

  /* ---------- auto-dismiss timers ---------- */
  private limitMsgTimer?: ReturnType<typeof window.setTimeout>;
  private settingsMsgTimer?: ReturnType<typeof window.setTimeout>;
  private locationMsgTimer?: ReturnType<typeof window.setTimeout>;
  locationSearch = '';
  locationSearching = false;
  geocodeResults: GeocodingResult[] = [];

  /* ---------- option definitions ---------- */
  helpOptions: { key: HelpOption; label: string }[] = [
    { key: 'INTRODUCTION_TO_CONNECTIONS', label: 'Introduction to connections' },
    { key: 'ANSWER_INDUSTRY_QUESTIONS', label: 'Answer industry specific questions' },
    { key: 'OPEN_DOORS_AT_WORKPLACE', label: 'Open doors at workplace' },
    { key: 'MEET_FOR_COFFEE', label: 'Meet for coffee' }
  ];

  goalOptions: { key: MentoringGoal; label: string }[] = [
    { key: 'MENTOR_YOUNG_PROFESSIONAL', label: 'Mentor a young professional' },
    { key: 'MENTOR_STUDENT', label: 'Mentor a student' },
    { key: 'CAREER_ADVICE', label: 'Career advice' },
    { key: 'RESUME_REVIEW', label: 'Resume review' },
    { key: 'INTERNSHIP', label: 'Internship' }
  ];

  /* ---------- form state ---------- */
  form: MentoringSettingsRequest = this.defaultForm();
  locationForm: LocationForm = this.defaultLocationForm();

  constructor(
    private settingsService: SettingsService,
    private locationService: LocationService,
    private userService: UserService,
    private authService: AuthService
  ) {}

  ngOnDestroy(): void {
    window.clearTimeout(this.limitMsgTimer);
    window.clearTimeout(this.settingsMsgTimer);
    window.clearTimeout(this.locationMsgTimer);
  }

  ngOnInit(): void {
    this.currentUserId = this.authService.getCurrentUserId();
    this.userService.getCurrent().subscribe({
      next: user => {
        this.currentUserId = user.id;
        this.loadSettings();
        this.loadLocation();
      },
      error: () => {
        this.loadSettings();
        this.loadLocation();
      }
    });
  }

  loadSettings(): void {
    this.loading = true;
    this.settingsService.getCurrent().subscribe({
      next: settings => {
        this.loading = false;
        this.fill(settings);
      },
      error: () => {
        this.loading = false;
        this.form = this.defaultForm();
      }
    });
  }

  loadLocation(): void {
    this.locationService.getCurrentLocation().subscribe({
      next: location => {
        if (location.locationLatitude != null && location.locationLongitude != null) {
          this.locationForm = {
            locationLabel: location.locationLabel || '',
            locationAddress: location.locationAddress || '',
            locationCity: location.locationCity || '',
            locationCountry: location.locationCountry || '',
            locationLatitude: location.locationLatitude,
            locationLongitude: location.locationLongitude
          };
        }
      }
    });
  }

  /* ---- counter helpers ---- */

  decrease(): void {
    const next = Math.max(MIN_MENTEES, (this.form.maxMentees ?? MIN_MENTEES) - 1);
    this.form.maxMentees = next;
    this.validateLimit();
  }

  increase(): void {
    const next = Math.min(MAX_MENTEES, (this.form.maxMentees ?? MIN_MENTEES) + 1);
    this.form.maxMentees = next;
    this.validateLimit();
  }

  onLimitInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const parsed = parseInt(raw, 10);
    this.form.maxMentees = Number.isNaN(parsed) ? 0 : parsed;
    this.validateLimit();
  }

  validateLimit(): void {
    const value = this.form.maxMentees;
    if (value == null || !Number.isInteger(value) || value < MIN_MENTEES || value > MAX_MENTEES) {
      this.limitError = `Please enter a valid number between ${MIN_MENTEES} and ${MAX_MENTEES}.`;
    } else {
      this.limitError = '';
    }
  }

  get limitInvalid(): boolean {
    return !!this.limitError;
  }

  /* ---- checkbox helpers ---- */

  isChecked(group: keyof MentoringSettingsRequest, value: HelpOption | MentoringGoal): boolean {
    return ((this.form[group] as (HelpOption | MentoringGoal)[]) || []).includes(value);
  }

  toggle(group: keyof MentoringSettingsRequest, value: HelpOption | MentoringGoal, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const values = new Set((this.form[group] as (HelpOption | MentoringGoal)[]) || []);
    checked ? values.add(value) : values.delete(value);
    (this.form as any)[group] = Array.from(values);
    this.settingsMessage = '';
    this.settingsError = '';
  }

  /* ---- save actions ---- */

  saveLimit(): void {
    this.validateLimit();
    if (this.limitInvalid || this.savingLimit) {
      return;
    }
    this.limitMessage = '';
    this.limitError = '';
    this.savingLimit = true;
    this.settingsService.updateMenteeLimit(this.form.maxMentees ?? 0).subscribe({
      next: data => {
        this.savingLimit = false;
        this.fill(data);
        this.showLimitMessage('Mentee limit updated successfully.');
      },
      error: err => {
        this.savingLimit = false;
        this.limitError = err?.error?.message || 'Failed to update mentee limit.';
      }
    });
  }

  saveSettings(): void {
    if (this.savingSettings) {
      return;
    }
    this.settingsMessage = '';
    this.settingsError = '';
    this.savingSettings = true;
    const payload: MentoringSettingsRequest = { ...this.form, userId: this.currentUserId };
    this.settingsService.upsertCurrent(payload).subscribe({
      next: data => {
        this.savingSettings = false;
        this.fill(data);
        this.showSettingsMessage('Mentorship settings updated successfully.');
      },
      error: err => {
        this.savingSettings = false;
        this.settingsError = err?.error?.message || 'Failed to update mentorship settings.';
      }
    });
  }

  /* ---- location ---- */

  searchLocation(): void {
    const query = this.locationSearch.trim();
    if (!query) {
      return;
    }
    this.locationSearching = true;
    this.locationError = '';
    this.locationService.geocode(query).subscribe({
      next: results => {
        this.geocodeResults = results;
        this.locationSearching = false;
        if (!results.length) {
          this.locationError = 'Aucun resultat trouve pour cette recherche.';
        }
      },
      error: () => {
        this.locationSearching = false;
        this.locationError = 'Impossible de rechercher cette adresse.';
      }
    });
  }

  selectGeocodeResult(result: GeocodingResult): void {
    this.locationForm = {
      locationLabel: result.label,
      locationAddress: result.address,
      locationCity: result.city || '',
      locationCountry: result.country || '',
      locationLatitude: result.latitude,
      locationLongitude: result.longitude
    };
    this.geocodeResults = [];
    this.locationSearch = result.displayName;
  }

  onPickerChange(coords: { latitude: number; longitude: number }): void {
    this.locationForm.locationLatitude = coords.latitude;
    this.locationForm.locationLongitude = coords.longitude;
  }

  saveLocation(): void {
    this.locationMessage = '';
    this.locationError = '';
    if (this.locationForm.locationLatitude == null || this.locationForm.locationLongitude == null) {
      this.locationError = 'Selectionnez une adresse ou cliquez sur la carte.';
      return;
    }
    const payload: UserLocationRequest = {
      locationLabel: this.locationForm.locationLabel.trim() || undefined,
      locationAddress: this.locationForm.locationAddress.trim() || undefined,
      locationCity: this.locationForm.locationCity.trim() || undefined,
      locationCountry: this.locationForm.locationCountry.trim() || undefined,
      locationLatitude: this.locationForm.locationLatitude,
      locationLongitude: this.locationForm.locationLongitude
    };
    this.locationService.updateCurrentLocation(payload).subscribe({
      next: location => {
        this.locationForm = {
          locationLabel: location.locationLabel || '',
          locationAddress: location.locationAddress || '',
          locationCity: location.locationCity || '',
          locationCountry: location.locationCountry || '',
          locationLatitude: location.locationLatitude,
          locationLongitude: location.locationLongitude
        };
        this.showLocationMessage('Location updated. You will appear on the mentors map.');
      },
      error: err => this.locationError = err?.error?.message || 'Impossible de sauvegarder la localisation.'
    });
  }

  /* ---- private helpers ---- */

  private fill(settings: MentoringSettingsResponse): void {
    this.form = {
      userId: settings.user.id,
      maxMentees: settings.maxMentees,
      offerHelpOptions: [...(settings.offerHelpOptions || [])],
      seekHelpOptions: [...(settings.seekHelpOptions || [])],
      offerMentoringGoals: [...(settings.offerMentoringGoals || [])],
      seekMentoringGoals: [...(settings.seekMentoringGoals || [])]
    };
    this.validateLimit();
  }

  private defaultForm(): MentoringSettingsRequest {
    return {
      userId: this.currentUserId,
      maxMentees: 1,
      offerHelpOptions: this.helpOptions.map(o => o.key),
      seekHelpOptions: this.helpOptions.map(o => o.key),
      offerMentoringGoals: this.goalOptions.map(o => o.key),
      seekMentoringGoals: this.goalOptions.map(o => o.key)
    };
  }

  private showLimitMessage(msg: string): void {
    window.clearTimeout(this.limitMsgTimer);
    this.limitMessage = msg;
    this.limitMsgTimer = window.setTimeout(() => { this.limitMessage = ''; }, 2000);
  }

  private showSettingsMessage(msg: string): void {
    window.clearTimeout(this.settingsMsgTimer);
    this.settingsMessage = msg;
    this.settingsMsgTimer = window.setTimeout(() => { this.settingsMessage = ''; }, 2000);
  }

  private showLocationMessage(msg: string): void {
    window.clearTimeout(this.locationMsgTimer);
    this.locationMessage = msg;
    this.locationMsgTimer = window.setTimeout(() => { this.locationMessage = ''; }, 2000);
  }

  private defaultLocationForm(): LocationForm {
    return {
      locationLabel: '',
      locationAddress: '',
      locationCity: '',
      locationCountry: '',
      locationLatitude: 36.8065,
      locationLongitude: 10.1815
    };
  }
}
