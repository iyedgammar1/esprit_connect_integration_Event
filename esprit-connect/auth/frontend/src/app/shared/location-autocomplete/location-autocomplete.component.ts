import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  forwardRef,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
} from '@angular/forms';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { LocationSuggestService } from '../../core/services/location-suggest.service';
import type { LocationSuggestion } from '../../core/models/location-suggestion.model';

@Component({
  selector: 'app-location-autocomplete',
  standalone: true,
  templateUrl: './location-autocomplete.component.html',
  styleUrl: './location-autocomplete.component.scss',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => LocationAutocompleteComponent),
      multi: true,
    },
  ],
})
export class LocationAutocompleteComponent implements ControlValueAccessor, OnInit {
  private locationApi = inject(LocationSuggestService);
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);
  private search$ = new Subject<string>();

  inputId = input('location');
  label = input('Location');
  searchingLabel = input('Searching…');
  noResultsLabel = input('No locations found');

  value = '';
  disabled = false;
  suggestions = signal<LocationSuggestion[]>([]);
  loading = signal(false);
  showDropdown = signal(false);
  noResults = signal(false);

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  ngOnInit(): void {
    this.search$
      .pipe(
        debounceTime(250),
        distinctUntilChanged(),
        tap((q) => {
          const trimmed = q.trim();
          if (trimmed.length >= 2) {
            this.showDropdown.set(true);
            this.loading.set(true);
            this.noResults.set(false);
          }
        }),
        switchMap((q) => {
          const trimmed = q.trim();
          if (trimmed.length < 2) {
            this.loading.set(false);
            this.noResults.set(false);
            return of([] as LocationSuggestion[]);
          }
          return this.locationApi.suggest(trimmed).pipe(
            catchError(() => of([] as LocationSuggestion[])),
            finalize(() => {
              this.loading.set(false);
              this.cdr.markForCheck();
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        const trimmed = this.value.trim();
        this.suggestions.set(list);
        const empty = trimmed.length >= 2 && list.length === 0 && !this.loading();
        this.noResults.set(empty);
        this.showDropdown.set(trimmed.length >= 2 && (list.length > 0 || empty || this.loading()));
        this.cdr.markForCheck();
      });
  }

  onInput(event: Event): void {
    const v = (event.target as HTMLInputElement).value;
    this.value = v;
    this.onChange(v);
    const trimmed = v.trim();
    if (trimmed.length < 2) {
      this.suggestions.set([]);
      this.showDropdown.set(false);
      this.noResults.set(false);
      this.loading.set(false);
      return;
    }
    this.search$.next(v);
  }

  onBlur(): void {
    this.onTouched();
    setTimeout(() => {
      this.showDropdown.set(false);
      this.cdr.markForCheck();
    }, 200);
  }

  onFocus(): void {
    const trimmed = this.value.trim();
    if (trimmed.length >= 2) {
      this.showDropdown.set(true);
      this.search$.next(this.value);
    }
  }

  select(s: LocationSuggestion): void {
    this.value = s.label;
    this.onChange(s.label);
    this.suggestions.set([]);
    this.showDropdown.set(false);
    this.noResults.set(false);
    this.cdr.markForCheck();
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.markForCheck();
  }
}
