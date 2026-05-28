import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LinkedInAuthService, type LinkedInForgotResponse } from '../../core/services/linkedin-auth.service';
import { LinkedInRegistrationDraftService } from '../../core/services/linkedin-registration-draft.service';
import { UiI18nService } from '../../core/services/ui-i18n.service';
import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from '../../core/utils/http-error.util';
import { environment } from '../../../environments/environment';
import { LocationAutocompleteComponent } from '../../shared/location-autocomplete/location-autocomplete.component';

function confirmNewPasswordMatches(): (control: AbstractControl) => ValidationErrors | null {
  return (control: AbstractControl): ValidationErrors | null => {
    const parent = control.parent;
    if (!parent) return null;
    const pw = parent.get('newPassword')?.value as string;
    const cv = control.value as string;
    if (!cv) return null;
    return pw === cv ? null : { mismatch: true };
  };
}

function confirmPasswordMatches(): (control: AbstractControl) => ValidationErrors | null {
  return (control: AbstractControl): ValidationErrors | null => {
    const parent = control.parent;
    if (!parent) return null;
    const pw = parent.get('password')?.value as string;
    const cv = control.value as string;
    if (!cv) return null;
    return pw === cv ? null : { mismatch: true };
  };
}

const GENERAL_OPTIONS = [
  { key: 'intro',       label: 'Introduction to connections' },
  { key: 'industry_qa', label: 'Answer industry specific questions' },
  { key: 'open_doors',  label: 'Open doors at workplace' },
  { key: 'coffee',      label: 'Meet for coffee' },
];

export const INSTITUTION_OPTIONS = [
  'ESE - Esprit School of Engineering',
  'ESB - Esprit School of Business',
  'ESM - Esprim Monastir',
  'Evening Classes',
  'Dual Studies',
] as const;

export const FIELD_OF_STUDY_OPTIONS = [
  'None',
  'Accountancy & Finance',
  'American Studies',
  'Anatomy',
  'Animation',
  'Architecture',
  'Archive and Information Studies',
  'Art and Design',
  'Biological Sciences',
  'Business',
  'Chemistry',
  'Civil Engineering',
  'Computing',
  'Dentistry',
  'Earth Sciences',
  'Economic Studies',
  'Education',
  'English',
  'Environmental Science',
  'European Studies',
  'Fine Art',
  'Forensic Anthropology',
  'Forensic Art',
  'Gender, Culture and Society',
  'Geography',
  'Graphic Design',
  'History',
  'Hospitality Management',
  'Illustration',
  'Interior Environmental Design',
  'Jewellery and Metal Design',
  'Languages',
  'Law',
  'Life Sciences',
  'Management',
  'Mathematics',
  'Medical Art',
  'Medical Education',
  'Medicine',
  'Midwifery',
  'Neuroscience',
  'Nursing',
  'Other Creative Art',
  'Other Science',
  'Pharmacology',
  'Philosophy',
  'Physics',
  'Physiology',
  'Surgery',
  'Textile Design',
  'Time Based Art',
  'Town and Regional Planning',
  'Water Law, Policy and Science',
];

const CUSTOM_FIELD_OF_STUDY_KEY = '__custom__';
const LINKEDIN_DRAFT_SESSION_KEY = 'ec_linkedin_draft_token';
const ALUMNI_REG_DRAFT_KEY = 'ec_alumni_reg_draft';

const MENTOR_SUB_OPTIONS = [
  { key: 'mentor_young_pro', label: 'Mentor a young professional' },
  { key: 'mentor_student',   label: 'Mentor a student' },
  { key: 'career_advice',    label: 'Career advice' },
  { key: 'resume_review',    label: 'Resume review' },
  { key: 'internship',       label: 'Internship' },
];

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, LocationAutocompleteComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private linkedInAuth = inject(LinkedInAuthService);
  private linkedInDraftApi = inject(LinkedInRegistrationDraftService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  protected i18n = inject(UiI18nService);

  registrationMode = signal<'email' | 'linkedin'>('email');
  linkedInScreen = signal<
    'account-choice' | 'login' | 'forgot' | 'code' | 'new-password' | 'password-changed' | 'authorize'
  >('login');
  linkedInPendingAuth = signal(false);
  linkedInVerified = signal(false);
  linkedInLoading = signal(false);
  linkedInError = signal('');
  linkedInSuccess = signal('');
  linkedInResetEmail = signal('');
  linkedInResetToken = signal('');
  linkedInMaskedEmail = signal('');
  linkedInEmailSent = signal(true);
  linkedInDeliveryHint = signal('');
  linkedInDevCode = signal('');
  showLiPassword = signal(false);
  showLiNewPassword = signal(false);
  showLiConfirmPassword = signal(false);

  // Step 0=basic, 0.5=email-sent (alumni), 1=advanced, 2=willing, 3=seeking
  step = signal(0);
  errorMsg = signal('');
  loading = signal(false);
  showSuccessModal = signal(false);
  alumniEmailSent = signal(false);
  alumniVerificationEmail = signal('');
  alumniEmailVerified = signal(false);
  alumniPasswordRef = signal<string | null>(null);

  institutionOpen = signal(false);

  willingSelected = signal<Set<string>>(new Set());
  willingMentor = signal(false);
  seekingSelected = signal<Set<string>>(new Set());
  seekingMentor = signal(false);

  profilePhotoUrl = signal<string | null>(null);

  /** Inscription via OAuth LinkedIn : formulaire Esprit après connexion LinkedIn. */
  linkedInOAuthMode = signal(false);
  linkedInProviderId = signal<string | null>(null);

  readonly generalOptions = GENERAL_OPTIONS;
  readonly mentorSubOptions = MENTOR_SUB_OPTIONS;
  readonly institutionOptions = INSTITUTION_OPTIONS;
  readonly fieldOfStudyOptions = FIELD_OF_STUDY_OPTIONS;
  readonly customFieldKey = CUSTOM_FIELD_OF_STUDY_KEY;

  customFieldsOfStudy = signal<string[]>([]);
  customDegreePickerIndex = signal<number | null>(null);
  showCustomDegreeInput = signal(false);
  customDegreeName = signal('');
  additionalInstitutionOpen = signal<number | null>(null);

  readonly registrationSteps = computed(() => {
    this.i18n.lang();
    return [
      { n: 1, label: this.i18n.t('regStepBasic') },
      { n: 2, label: this.i18n.t('regStepAdvanced') },
      { n: 3, label: this.i18n.t('regStepWilling') },
      { n: 4, label: this.i18n.t('regStepSeeking') },
    ] as const;
  });

  readonly graduationYears = Array.from({ length: 20 }, (_, i) => String(new Date().getFullYear() - 5 + i));

  step1Form = this.fb.nonNullable.group({
    role: ['', Validators.required],
    firstName:  ['', [Validators.required, Validators.maxLength(80)]],
    lastName:   ['', [Validators.required, Validators.maxLength(80)]],
    email:      ['', [Validators.required, Validators.email]],
    password:   ['', [Validators.required, Validators.minLength(8),
      Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$')]],
    confirmPassword: ['', [Validators.required, confirmPasswordMatches()]],
    studentId:    [''],
    dateOfBirth:  [''],
    fieldOfStudy: [''],
    institution:  [''],
    promo:        [''],
    additionalDegrees: this.fb.array([] as FormGroup[]),
    acceptTerms:  [false, Validators.requiredTrue],
  });

  advancedForm = this.fb.nonNullable.group({
    location: ['', Validators.required],
  });

  linkedInForm = this.fb.nonNullable.group({
    liEmail: ['', [Validators.required, Validators.email]],
    liPassword: ['', [Validators.required, Validators.minLength(6)]],
  });

  liForgotForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  liCodeForm = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  liNewPasswordForm = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required, confirmNewPasswordMatches()]],
    signOutAllDevices: [true],
  });

  ngOnInit(): void {
    // Alumni email verification continuation
    const continueToken = this.route.snapshot.queryParamMap.get('continueToken');
    if (continueToken) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { continueToken: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      this.restoreAlumniDraftFromToken(continueToken);
      return;
    }

    const draftFromUrl = this.route.snapshot.queryParamMap.get('linkedinDraft');
    const draftToken = draftFromUrl ?? sessionStorage.getItem(LINKEDIN_DRAFT_SESSION_KEY);

    if (draftToken) {
      if (draftFromUrl) {
        sessionStorage.setItem(LINKEDIN_DRAFT_SESSION_KEY, draftFromUrl);
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { linkedinDraft: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
      this.loadLinkedInRegistrationDraft(draftToken);
      return;
    }

    if (this.route.snapshot.queryParamMap.get('pending') === '1') {
      this.showSuccessModal.set(true);
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { pending: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      return;
    }

    if (this.route.snapshot.queryParamMap.get('via') === 'linkedin') {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { via: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      this.showLinkedInAccountChoice();
      return;
    }
  }

  private restoreAlumniDraftFromToken(token: string): void {
    this.loading.set(true);
    this.auth.retrieveRegistrationDraft(token).subscribe({
      next: (draft) => {
        this.loading.set(false);
        this.restoreStep1FromDraft(draft as Record<string, unknown>);
        localStorage.removeItem(ALUMNI_REG_DRAFT_KEY);
        if (draft.passwordRef) {
          this.alumniPasswordRef.set(draft.passwordRef);
        }
        this.alumniEmailSent.set(false);
        this.alumniEmailVerified.set(false);
        this.step.set(1);  // go directly to step 2 (Profil avancé)
      },
      error: (e) => {
        this.loading.set(false);
        this.errorMsg.set(
          e?.error?.message ?? 'Lien expiré ou invalide. Veuillez recommencer l\'inscription.'
        );
      },
    });
  }

  private restoreStep1FromDraft(draft: Record<string, unknown>): void {
    this.step1Form.patchValue({
      role:           (draft['role'] as string) || 'ALUMNI',
      firstName:      (draft['firstName'] as string) || '',
      lastName:       (draft['lastName'] as string) || '',
      email:          (draft['email'] as string) || '',
      password:       (draft['password'] as string) || '',
      confirmPassword:(draft['confirmPassword'] as string) || '',
      dateOfBirth:    (draft['dateOfBirth'] as string) || '',
      institution:    (draft['institution'] as string) || '',
      promo:          (draft['promo'] as string) || '',
      acceptTerms:    true,
    });
    if (draft['profilePhotoUrl']) {
      this.profilePhotoUrl.set(draft['profilePhotoUrl'] as string);
    }
    this.updateRoleValidators();
  }

  showLinkedInAccountChoice(): void {
    this.registrationMode.set('linkedin');
    this.linkedInScreen.set('account-choice');
    this.linkedInError.set('');
  }

  startLinkedInRegister(chooseAnotherAccount = false): void {
    if (chooseAnotherAccount) {
      window.location.href = `${environment.apiUrl}/auth/linkedin/switch-account?intent=register`;
      return;
    }
    window.location.href = `${environment.apiUrl}/auth/linkedin?intent=register`;
  }

  private loadLinkedInRegistrationDraft(draftToken: string): void {
    this.linkedInDraftApi.fetchDraft(draftToken).subscribe({
      next: (draft) => {
        sessionStorage.removeItem(LINKEDIN_DRAFT_SESSION_KEY);
        this.applyLinkedInRegistrationDraft(draft);
      },
      error: (e: HttpErrorResponse) => {
        sessionStorage.removeItem(LINKEDIN_DRAFT_SESSION_KEY);
        this.errorMsg.set(apiErrorMessage(e, 'Session LinkedIn expirée. Reconnectez-vous avec LinkedIn.'));
      },
    });
  }

  private applyLinkedInRegistrationDraft(draft: {
    providerId: string;
    email: string;
    firstName: string;
    lastName: string;
    pictureUrl: string | null;
  }): void {
    this.linkedInOAuthMode.set(true);
    this.linkedInProviderId.set(draft.providerId);
    this.linkedInVerified.set(true);
    this.registrationMode.set('email');
    this.step.set(0);

    const email = this.isEspritStudentEmail(draft.email)
      ? draft.email.trim()
      : this.suggestEspritStudentEmail(draft.firstName, draft.lastName) || draft.email.trim();

    this.step1Form.patchValue({
      role: 'STUDENT',
      firstName: draft.firstName || '',
      lastName: draft.lastName || '',
      email,
      password: '',
      confirmPassword: '',
    });
    this.updateStudentValidators();
    this.clearPasswordValidators();

    if (draft.pictureUrl) {
      this.profilePhotoUrl.set(draft.pictureUrl);
    }
  }

  private clearPasswordValidators(): void {
    const pw = this.step1Form.get('password')!;
    const cpw = this.step1Form.get('confirmPassword')!;
    pw.clearValidators();
    cpw.clearValidators();
    pw.updateValueAndValidity({ emitEvent: false });
    cpw.updateValueAndValidity({ emitEvent: false });
  }

  private restorePasswordValidators(): void {
    const pw = this.step1Form.get('password')!;
    const cpw = this.step1Form.get('confirmPassword')!;
    pw.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$'),
    ]);
    cpw.setValidators([Validators.required, confirmPasswordMatches()]);
    pw.updateValueAndValidity({ emitEvent: false });
    cpw.updateValueAndValidity({ emitEvent: false });
  }

  @HostListener('document:keydown', ['$event'])
  onEscape(ev: KeyboardEvent): void {
    if (ev.key !== 'Escape' || this.registrationMode() !== 'linkedin') return;
    if (this.linkedInScreen() === 'account-choice' || this.linkedInScreen() === 'login') {
      this.closeLinkedInMode();
    } else if (this.linkedInScreen() === 'authorize') {
      this.linkedInScreen.set(this.linkedInPendingAuth() ? 'password-changed' : 'login');
    } else if (this.linkedInScreen() === 'password-changed') {
      this.linkedInScreen.set('login');
    } else {
      this.backToLinkedInLogin();
    }
  }

  openLinkedInMode(): void {
    this.showLinkedInAccountChoice();
  }

  closeLinkedInMode(): void {
    this.registrationMode.set('email');
    this.linkedInScreen.set('login');
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { via: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  backToLinkedInLogin(): void {
    this.linkedInScreen.set('login');
    this.linkedInError.set('');
  }

  openForgotPassword(ev: Event): void {
    ev.preventDefault();
    const email = this.linkedInForm.get('liEmail')!.value.trim();
    if (email) {
      this.liForgotForm.patchValue({ email });
    }
    this.linkedInError.set('');
    this.linkedInSuccess.set('');
    this.linkedInScreen.set('forgot');
  }

  changeResetEmail(): void {
    this.linkedInScreen.set('forgot');
    this.linkedInError.set('');
  }

  toggleLiPassword(): void {
    this.showLiPassword.update((v) => !v);
  }

  toggleLiNewPassword(): void {
    this.showLiNewPassword.update((v) => !v);
  }

  toggleLiConfirmPassword(): void {
    this.showLiConfirmPassword.update((v) => !v);
  }

  submitForgotRequest(): void {
    this.liForgotForm.markAllAsTouched();
    if (this.liForgotForm.invalid) return;

    const email = this.liForgotForm.get('email')!.value.trim();
    this.linkedInLoading.set(true);
    this.linkedInError.set('');

    this.linkedInAuth.forgotPassword(email).subscribe({
      next: (res) => {
        this.linkedInLoading.set(false);
        this.applyForgotResponse(email, res);
      },
      error: (e: HttpErrorResponse) => {
        this.linkedInLoading.set(false);
        this.linkedInError.set(this.linkedInHttpError(e, 'Impossible d\'envoyer le code.'));
      },
    });
  }

  private applyForgotResponse(email: string, res: LinkedInForgotResponse): void {
    this.linkedInResetEmail.set(email);
    this.linkedInMaskedEmail.set(res.maskedEmail);
    this.linkedInEmailSent.set(res.emailSent !== false);
    this.linkedInDeliveryHint.set(res.deliveryHint ?? '');
    this.linkedInDevCode.set(res.devCode ?? '');
    this.liCodeForm.reset();
    this.linkedInScreen.set('code');
    if (!this.linkedInEmailSent() && !this.linkedInDevCode()) {
      this.linkedInSuccess.set(res.message);
    } else {
      this.linkedInSuccess.set('');
    }
  }

  resendCode(): void {
    const email = this.linkedInResetEmail();
    if (!email) return;
    this.linkedInLoading.set(true);
    this.linkedInError.set('');
    this.linkedInAuth.forgotPassword(email).subscribe({
      next: (res) => {
        this.linkedInLoading.set(false);
        this.linkedInMaskedEmail.set(res.maskedEmail);
        this.linkedInEmailSent.set(res.emailSent !== false);
        this.linkedInDeliveryHint.set(res.deliveryHint ?? '');
        this.linkedInDevCode.set(res.devCode ?? '');
        this.linkedInSuccess.set(
          res.emailSent !== false
            ? 'Un nouveau code a été envoyé.'
            : res.message,
        );
      },
      error: (e: HttpErrorResponse) => {
        this.linkedInLoading.set(false);
        this.linkedInError.set(this.linkedInHttpError(e, 'Impossible de renvoyer le code.'));
      },
    });
  }

  submitVerifyCode(): void {
    this.liCodeForm.markAllAsTouched();
    if (this.liCodeForm.invalid) return;

    const email = this.linkedInResetEmail();
    const code = this.liCodeForm.get('code')!.value.trim();
    this.linkedInLoading.set(true);
    this.linkedInError.set('');
    this.linkedInSuccess.set('');

    this.linkedInAuth.verifyCode(email, code).subscribe({
      next: (res) => {
        this.linkedInLoading.set(false);
        this.linkedInResetToken.set(res.resetToken);
        this.liNewPasswordForm.reset({ signOutAllDevices: true });
        this.linkedInScreen.set('new-password');
      },
      error: (e: HttpErrorResponse) => {
        this.linkedInLoading.set(false);
        this.linkedInError.set(this.linkedInHttpError(e, 'Code invalide.'));
      },
    });
  }

  submitNewLinkedInPassword(): void {
    this.liNewPasswordForm.markAllAsTouched();
    if (this.liNewPasswordForm.invalid) return;

    const v = this.liNewPasswordForm.getRawValue();
    this.linkedInLoading.set(true);
    this.linkedInError.set('');

    this.linkedInAuth.resetPassword({
      email: this.linkedInResetEmail(),
      resetToken: this.linkedInResetToken(),
      newPassword: v.newPassword,
      confirmPassword: v.confirmPassword,
    }).subscribe({
      next: () => {
        this.linkedInLoading.set(false);
        const email = this.linkedInResetEmail();
        this.linkedInForm.patchValue({ liEmail: email, liPassword: v.newPassword });
        this.linkedInError.set('');
        this.linkedInSuccess.set('');
        this.linkedInPendingAuth.set(true);
        this.linkedInScreen.set('password-changed');
      },
      error: (e: HttpErrorResponse) => {
        this.linkedInLoading.set(false);
        this.linkedInError.set(this.linkedInHttpError(e, 'Impossible de mettre à jour le mot de passe.'));
      },
    });
  }

  openLinkedInAuthorize(): void {
    this.linkedInScreen.set('authorize');
    this.linkedInError.set('');
  }

  denyLinkedInAuthorize(): void {
    this.linkedInScreen.set(this.linkedInPendingAuth() ? 'password-changed' : 'login');
  }

  confirmLinkedInAuthorize(): void {
    this.completeLinkedInConnection();
  }

  submitLinkedInSignIn(): void {
    this.linkedInForm.markAllAsTouched();
    if (this.linkedInForm.invalid) return;
    this.linkedInPendingAuth.set(false);
    this.completeLinkedInConnection();
  }

  private completeLinkedInConnection(): void {
    const email = this.linkedInForm.get('liEmail')!.value.trim();
    const password = this.linkedInForm.get('liPassword')!.value;

    this.linkedInLoading.set(true);
    this.linkedInError.set('');

    this.linkedInAuth.login(email, password).subscribe({
      next: () => {
        this.linkedInLoading.set(false);
        this.linkedInVerified.set(true);
        this.linkedInPendingAuth.set(false);
        this.step1Form.get('email')!.setValue(email);
        this.prefillNameFromEmail(email);
        this.registrationMode.set('email');
        this.linkedInScreen.set('login');
        this.errorMsg.set('');
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { via: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      },
      error: (e: HttpErrorResponse) => {
        this.linkedInLoading.set(false);
        this.linkedInError.set(this.linkedInHttpError(e, 'Identifiants LinkedIn incorrects.'));
        if (this.linkedInScreen() === 'authorize') {
          this.linkedInScreen.set('login');
        }
      },
    });
  }

  get linkedInOAuthEmail(): string {
    return this.linkedInForm.get('liEmail')?.value?.trim()
      || this.linkedInResetEmail()
      || '';
  }

  get linkedInOAuthInitials(): string {
    const email = this.linkedInOAuthEmail;
    const local = email.split('@')[0] ?? '?';
    const parts = local.replace(/[._-]+/g, ' ').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return local.slice(0, 2).toUpperCase();
  }

  private linkedInHttpError(e: HttpErrorResponse, fallback: string): string {
    if (e.status === 0) {
      return 'Serveur API inaccessible. Démarrez esprit-connect-api sur le port 8081, puis réessayez.';
    }
    if (typeof e.error === 'string' && e.error) {
      return e.error;
    }
    if (e.error?.message) {
      return e.error.message;
    }
    if (e.message) {
      return e.message;
    }
    return fallback;
  }

  private prefillNameFromEmail(email: string): void {
    const local = email.split('@')[0] ?? '';
    const parts = local.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      this.step1Form.get('firstName')!.setValue(
        parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase(),
      );
      this.step1Form.get('lastName')!.setValue(
        parts.slice(1).join(' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      );
    }
  }

  constructor() {
    this.step1Form.get('password')?.valueChanges.subscribe(() => {
      this.step1Form.get('confirmPassword')?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
    });
    this.liNewPasswordForm.get('newPassword')?.valueChanges.subscribe(() => {
      this.liNewPasswordForm.get('confirmPassword')?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
    });
    this.updateStudentValidators();
  }

  get isStudent(): boolean {
    return this.step1Form.get('role')?.value === 'STUDENT';
  }

  get isAlumni(): boolean {
    return this.step1Form.get('role')?.value === 'ALUMNI';
  }

  get emailStudentFormatError(): boolean {
    if (!this.isStudent) return false;
    const v = this.step1Form.get('email')!.value;
    if (!v) return false;
    return !this.isEspritStudentEmail(v);
  }

  private isEspritStudentEmail(email: string): boolean {
    return /^[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*@esprit\.tn$/i.test(email.trim());
  }

  /** Suggestion prenom.nom@esprit.tn à partir du profil LinkedIn. */
  private suggestEspritStudentEmail(firstName: string, lastName: string): string {
    const normalize = (value: string) =>
      value
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const prenom = normalize(firstName);
    const nom = normalize(lastName);
    if (!prenom || !nom) return '';
    return `${prenom}.${nom}@esprit.tn`;
  }

  onRoleChange(): void {
    this.updateRoleValidators();
    if (!this.isStudent) {
      this.institutionOpen.set(false);
    }
    if (this.linkedInOAuthMode()) {
      this.clearPasswordValidators();
    }
  }

  private updateStudentValidators(): void {
    this.updateRoleValidators();
  }

  private updateRoleValidators(): void {
    const isStudent = this.isStudent;
    const isAlumni = this.isAlumni;

    // studentId and fieldOfStudy: student-only
    for (const name of ['studentId', 'fieldOfStudy'] as const) {
      const c = this.step1Form.get(name)!;
      if (isStudent) { c.setValidators(Validators.required); }
      else { c.clearValidators(); c.setValue(''); }
      c.updateValueAndValidity({ emitEvent: false });
    }

    // dateOfBirth: student + alumni
    const dob = this.step1Form.get('dateOfBirth')!;
    if (isStudent || isAlumni) { dob.setValidators(Validators.required); }
    else { dob.clearValidators(); dob.setValue(''); }
    dob.updateValueAndValidity({ emitEvent: false });

    // institution: student + alumni
    const inst = this.step1Form.get('institution')!;
    if (isStudent || isAlumni) { inst.setValidators(Validators.required); }
    else { inst.clearValidators(); inst.setValue(''); }
    inst.updateValueAndValidity({ emitEvent: false });

    // promo: alumni-only
    const promo = this.step1Form.get('promo')!;
    if (isAlumni) { promo.setValidators(Validators.required); }
    else { promo.clearValidators(); promo.setValue(''); }
    promo.updateValueAndValidity({ emitEvent: false });

    if (!isStudent) {
      this.additionalDegrees.clear();
    }
  }

  get progressStep(): number {
    return this.step() + 1;
  }

  onProfilePhotoSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this.errorMsg.set('Veuillez choisir une image (JPG, PNG).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.errorMsg.set('La photo ne doit pas dépasser 2 Mo.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => this.profilePhotoUrl.set(reader.result as string);
    reader.readAsDataURL(file);
    this.errorMsg.set('');
  }

  openInstitutionPicker(): void {
    this.institutionOpen.set(true);
  }

  closeInstitutionPicker(): void {
    this.institutionOpen.set(false);
  }

  selectInstitution(value: string): void {
    this.step1Form.get('institution')!.setValue(value);
    this.step1Form.get('institution')!.markAsTouched();
    this.institutionOpen.set(false);
  }

  get additionalDegrees(): FormArray<FormGroup> {
    return this.step1Form.get('additionalDegrees') as FormArray<FormGroup>;
  }

  get allFieldOfStudyOptions(): string[] {
    return [...this.fieldOfStudyOptions, ...this.customFieldsOfStudy()];
  }

  addDegree(): void {
    const group = this.fb.nonNullable.group({
      fieldOfStudy: ['', Validators.required],
      institution: ['', Validators.required],
    });
    this.additionalDegrees.push(group);
  }

  removeDegree(index: number): void {
    this.additionalDegrees.removeAt(index);
    if (this.additionalInstitutionOpen() === index) {
      this.additionalInstitutionOpen.set(null);
    }
  }

  onFieldOfStudyChange(event: Event, index: number | null = null): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === CUSTOM_FIELD_OF_STUDY_KEY) {
      this.customDegreePickerIndex.set(index);
      this.showCustomDegreeInput.set(true);
      this.customDegreeName.set('');
      this.setFieldOfStudyValue('', index);
    } else {
      this.setFieldOfStudyValue(value, index);
    }
  }

  private setFieldOfStudyValue(value: string, index: number | null): void {
    if (index === null) {
      this.step1Form.get('fieldOfStudy')!.setValue(value);
    } else {
      const grp = this.additionalDegrees.at(index) as FormGroup;
      grp.get('fieldOfStudy')!.setValue(value);
    }
  }

  onCustomDegreeNameInput(event: Event): void {
    const v = (event.target as HTMLInputElement).value;
    this.customDegreeName.set(v);
  }

  confirmCustomDegree(): void {
    const name = this.customDegreeName().trim();
    if (!name) return;
    const exists = this.allFieldOfStudyOptions.some(
      (o) => o.toLowerCase() === name.toLowerCase(),
    );
    if (!exists) {
      this.customFieldsOfStudy.update((arr) => [...arr, name]);
    }
    this.setFieldOfStudyValue(name, this.customDegreePickerIndex());
    this.showCustomDegreeInput.set(false);
    this.customDegreePickerIndex.set(null);
    this.customDegreeName.set('');
  }

  cancelCustomDegree(): void {
    this.showCustomDegreeInput.set(false);
    this.customDegreePickerIndex.set(null);
    this.customDegreeName.set('');
  }

  openAdditionalInstitutionPicker(index: number): void {
    this.additionalInstitutionOpen.set(index);
  }

  closeAdditionalInstitutionPicker(): void {
    this.additionalInstitutionOpen.set(null);
  }

  selectAdditionalInstitution(index: number, value: string): void {
    const grp = this.additionalDegrees.at(index) as FormGroup;
    grp.get('institution')!.setValue(value);
    grp.get('institution')!.markAsTouched();
    this.additionalInstitutionOpen.set(null);
  }

  nextFromStep1(): void {
    this.step1Form.markAllAsTouched();
    if (!this.profilePhotoUrl()) {
      this.errorMsg.set(this.i18n.t('regPhotoRequired'));
      return;
    }
    if (this.emailStudentFormatError) {
      this.errorMsg.set("Format email invalide : utilisez prenom.nom@esprit.tn");
      return;
    }
    if (this.step1Form.invalid) {
      const invalid = Object.entries(this.step1Form.controls)
        .filter(([, c]) => c.invalid).map(([k]) => k);
      this.errorMsg.set(`Champs invalides : ${invalid.join(', ')}`);
      return;
    }
    this.errorMsg.set('');

    // Email already verified via link — go directly to step 2
    if (this.isAlumni && this.alumniEmailVerified()) {
      this.alumniEmailVerified.set(false);
      this.step.set(1);
      return;
    }

    // Alumni: save draft, send email, show verification screen
    if (this.isAlumni && !this.alumniEmailSent()) {
      const v = this.step1Form.getRawValue();
      const draft = {
        role: v.role, firstName: v.firstName, lastName: v.lastName,
        email: v.email, password: v.password, confirmPassword: v.confirmPassword,
        dateOfBirth: v.dateOfBirth, institution: v.institution, promo: v.promo,
        profilePhotoUrl: this.profilePhotoUrl(),
      };
      localStorage.setItem(ALUMNI_REG_DRAFT_KEY, JSON.stringify(draft));
      this.alumniVerificationEmail.set(v.email.trim());
      this.alumniEmailSent.set(true);
      this.sendVerificationEmail(v.email.trim(), v.firstName.trim());
      return;
    }

    this.alumniEmailSent.set(false);
    this.step.set(1);
  }

  resendVerificationEmail(): void {
    const email = this.alumniVerificationEmail();
    const firstName = this.step1Form.get('firstName')!.value.trim();
    if (!email) return;
    this.sendVerificationEmail(email, firstName);
  }

  private sendVerificationEmail(email: string, firstName: string): void {
    const v = this.step1Form.getRawValue();
    this.auth.requestRegistrationEmail({
      email,
      firstName,
      lastName:        v.lastName.trim(),
      role:            v.role,
      password:        v.password || undefined,
      dateOfBirth:     v.dateOfBirth || undefined,
      institution:     v.institution.trim() || undefined,
      promo:           v.promo.trim() || undefined,
      profilePhotoUrl: this.profilePhotoUrl() ?? undefined,
    }).subscribe({
      next: () => { /* sent silently */ },
      error: () => { /* fail silently — dev mode logs the link */ },
    });
  }

  nextFromAdvanced(): void {
    if (this.advancedForm.invalid) {
      this.advancedForm.markAllAsTouched();
      return;
    }
    this.step.set(2);
  }

  nextFromWilling(): void {
    this.step.set(3);
  }

  toggleWilling(key: string): void {
    const s = new Set(this.willingSelected());
    s.has(key) ? s.delete(key) : s.add(key);
    this.willingSelected.set(s);
  }

  onWillingMentor(e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    this.willingMentor.set(checked);
    if (!checked) {
      const s = new Set(this.willingSelected());
      MENTOR_SUB_OPTIONS.forEach(o => s.delete(o.key));
      this.willingSelected.set(s);
    }
  }

  toggleSeeking(key: string): void {
    const s = new Set(this.seekingSelected());
    s.has(key) ? s.delete(key) : s.add(key);
    this.seekingSelected.set(s);
  }

  onSeekingMentor(e: Event): void {
    const checked = (e.target as HTMLInputElement).checked;
    this.seekingMentor.set(checked);
    if (!checked) {
      const s = new Set(this.seekingSelected());
      MENTOR_SUB_OPTIONS.forEach(o => s.delete(o.key));
      this.seekingSelected.set(s);
    }
  }

  finish(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    const v = this.step1Form.getRawValue();

    const willingArr = [...this.willingSelected()];
    if (this.willingMentor()) willingArr.unshift('mentor');
    const seekingArr = [...this.seekingSelected()];
    if (this.seekingMentor()) seekingArr.unshift('need_mentor');

    let additionalDegreesPayload: string | undefined;
    if (this.isStudent && this.additionalDegrees.length > 0) {
      const list = this.additionalDegrees.controls
        .map((grp) => {
          const g = grp as FormGroup;
          return {
            fieldOfStudy: (g.get('fieldOfStudy')!.value as string).trim(),
            institution: (g.get('institution')!.value as string).trim(),
          };
        })
        .filter((d) => d.fieldOfStudy && d.institution);
      if (list.length > 0) {
        additionalDegreesPayload = JSON.stringify(list);
      }
    }

    const linkedIn = this.linkedInOAuthMode();
    const body: Parameters<AuthService['register']>[0] = {
      email:       v.email.trim(),
      firstName:   v.firstName.trim(),
      lastName:    v.lastName.trim(),
      role:        v.role,
      avatarUrl:   this.profilePhotoUrl() ?? undefined,
      studentId:   this.isStudent ? v.studentId.trim() : undefined,
      dateOfBirth: (this.isStudent || this.isAlumni) ? v.dateOfBirth : undefined,
      fieldOfStudy: this.isStudent ? v.fieldOfStudy.trim() : undefined,
      institution: (this.isStudent || this.isAlumni) ? v.institution.trim() : undefined,
      promo:       this.isAlumni ? v.promo.trim() : undefined,
      additionalDegrees: additionalDegreesPayload,
      location:    this.advancedForm.get('location')!.value.trim(),
      willingHelp: willingArr.join(','),
      seekingHelp: seekingArr.join(','),
    };
    if (linkedIn && this.linkedInProviderId()) {
      body.linkedInProviderId = this.linkedInProviderId()!;
    } else if (this.alumniPasswordRef()) {
      body.passwordRef = this.alumniPasswordRef()!;
      this.alumniPasswordRef.set(null);
    } else {
      body.password = v.password;
    }

    this.auth.register(body).subscribe({
      next: () => {
        this.loading.set(false);
        this.showSuccessModal.set(true);
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.errorMsg.set(apiErrorMessage(e, 'Inscription impossible'));
      },
    });
  }

  closeModal(): void {
    this.showSuccessModal.set(false);
    this.router.navigate(['/']);
  }
}
