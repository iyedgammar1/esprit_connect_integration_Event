import type { LocationSuggestion } from '../models/location-suggestion.model';

interface PhotonFeature {
  properties?: Record<string, string | undefined>;
}

interface PhotonGeoJson {
  features?: PhotonFeature[];
}

function firstNonBlank(...values: (string | undefined)[]): string | null {
  for (const v of values) {
    const t = v?.trim();
    if (t) return t;
  }
  return null;
}

function buildLabel(city: string | null, state: string | null, country: string | null): string {
  const parts: string[] = [];
  if (city) parts.push(city);
  if (state && state.toLowerCase() !== city?.toLowerCase()) parts.push(state);
  if (country && !parts.some((p) => p.toLowerCase() === country.toLowerCase())) {
    parts.push(country);
  }
  return parts.join(', ');
}

export function parsePhotonResponse(data: PhotonGeoJson): LocationSuggestion[] {
  const seen = new Set<string>();
  const out: LocationSuggestion[] = [];
  for (const feature of data.features ?? []) {
    const p = feature.properties ?? {};
    const city = firstNonBlank(
      p['city'],
      p['name'],
      p['locality'],
      p['town'],
      p['village'],
      p['municipality'],
      p['district'],
    );
    const state = firstNonBlank(p['state'], p['county'], p['region']);
    const country = p['country']?.trim() || null;
    const label = buildLabel(city, state, country);
    if (!label || seen.has(label)) continue;
    seen.add(label);
    out.push({ label, city, state, country });
  }
  return out;
}
