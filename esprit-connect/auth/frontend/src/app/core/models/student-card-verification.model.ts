/** Result of ESPRIT student card OCR validation */
export type StudentCardVerificationType = 'student' | 'alumni' | 'invalid';

export interface StudentCardVerificationResult {
  type: StudentCardVerificationType;
  message: string;
  /** e.g. "2025-2026" */
  detectedAcademicYear?: string;
  currentAcademicYear: string;
  hasCarteEtudiant: boolean;
  hasEspritLogo: boolean;
  hasCurrentAcademicYear: boolean;
  hasOlderAcademicYear: boolean;
}

export interface StudentCardVerifyApiResponse {
  type: StudentCardVerificationType;
  message: string;
  detectedAcademicYear?: string;
  currentAcademicYear: string;
  verificationToken: string;
  expiresAt: string;
}
