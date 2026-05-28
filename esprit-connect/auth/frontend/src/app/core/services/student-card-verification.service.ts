import { Injectable } from '@angular/core';
import type { StudentCardVerificationResult, StudentCardVerificationType } from '../models/student-card-verification.model';

/** Normalize French text for fuzzy matching (accents, case). */
export function normalizeCardText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Academic year starting in September (e.g. May 2026 → 2025-2026). */
export function getCurrentAcademicYear(date = new Date()): string {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  return m >= 9 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

/** OCR often splits years as "2025 / 2026" or "2025-2026". */
const ACADEMIC_YEAR_PATTERN = /20\d{2}\s*(?:[-\u2013/]\s*|\s+)\s*20\d{2}/g;

/** Detect ESPRIT branding despite common OCR mistakes (glare, stylized logo font). */
export function detectEspritBrand(...texts: string[]): boolean {
  for (const raw of texts) {
    if (!raw?.trim()) continue;
    const n = normalizeCardText(raw);
    if (!n) continue;

    if (/\bespr[i1lt]/.test(n) || /\bespr\b/.test(n) || n.includes('esprit')) {
      return true;
    }
    if (n.includes('honoris') || n.includes('se former autrement')) {
      return true;
    }
    if (n.includes('united universities') || n.includes('honori')) {
      return true;
    }
  }
  return false;
}

/** Extract normalized academic years from OCR text. */
export function extractAcademicYears(raw: string): string[] {
  const years = new Set<string>();
  for (const m of raw.matchAll(ACADEMIC_YEAR_PATTERN)) {
    const parts = m[0].match(/20\d{2}/g);
    if (parts?.length === 2) {
      years.add(`${parts[0]}-${parts[1]}`);
    }
  }
  return [...years];
}

@Injectable({ providedIn: 'root' })
export class StudentCardVerificationService {
  readonly currentAcademicYear = getCurrentAcademicYear();

  /**
   * Validates OCR text from front + back of an ESPRIT student card.
   */
  validateFromOcrText(frontText: string, backText: string): StudentCardVerificationResult {
    const raw = `${frontText}\n${backText}`;
    const t = normalizeCardText(raw);
    const frontNorm = normalizeCardText(frontText);

    const hasCarteEtudiant =
      frontNorm.includes('carte etudiant') ||
      frontNorm.includes('carte etudiante') ||
      t.includes('carte etudiant');

    const hasEspritLogo = detectEspritBrand(frontText, backText);

    const yearMatches = extractAcademicYears(raw);
    const currentAY = this.currentAcademicYear;

    const hasCurrentAcademicYear =
      yearMatches.includes(currentAY) ||
      t.includes(`annee universitaire ${currentAY.replace('-', ' ')}`) ||
      t.includes(`annee universitaire ${currentAY}`) ||
      (t.includes('annee universitaire') && yearMatches.includes(currentAY));

    const hasOlderAcademicYear = yearMatches.some((y) => y !== currentAY && y < currentAY);

    const base = {
      currentAcademicYear: currentAY,
      hasCarteEtudiant,
      hasEspritLogo,
      hasCurrentAcademicYear,
      hasOlderAcademicYear,
    };

    if (!hasCarteEtudiant || !hasEspritLogo) {
      const missing: string[] = [];
      if (!hasCarteEtudiant) missing.push('"Carte Étudiant"');
      if (!hasEspritLogo) missing.push('logo ESPRIT');
      return {
        ...base,
        type: 'invalid',
        message: `Carte non reconnue : ${missing.join(' et ')} non détecté(s). Vérifiez l'éclairage et réessayez.`,
      };
    }

    if (hasCurrentAcademicYear) {
      return {
        ...base,
        type: 'student',
        detectedAcademicYear: currentAY,
        message: `Carte étudiant ESPRIT — année universitaire ${currentAY} vérifiée avec succès.`,
      };
    }

    if (hasOlderAcademicYear) {
      const detectedYear = yearMatches.find((y) => y !== currentAY && y < currentAY) ?? '';
      return {
        ...base,
        type: 'alumni',
        detectedAcademicYear: detectedYear,
        message: `Carte ESPRIT détectée — année universitaire ${detectedYear}. Votre profil sera enregistré comme Alumni.`,
      };
    }

    return {
      ...base,
      type: 'invalid',
      message: `Année universitaire introuvable. La mention « année universitaire ${currentAY} » doit être visible sur la carte.`,
    };
  }

  isAcceptableType(type: StudentCardVerificationType | null): type is 'student' | 'alumni' {
    return type === 'student' || type === 'alumni';
  }
}
