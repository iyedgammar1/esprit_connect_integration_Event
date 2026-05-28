export type AccountStatus = 'PENDING' | 'PENDING_ADMIN_REVIEW' | 'ACTIVE' | 'REJECTED' | 'BANNED';
export type RoleName = 'STUDENT' | 'TEACHER_STAFF' | 'ALUMNI' | 'RECRUITER' | 'ADMIN';

export interface UserAdmin {
  id: number;
  email: string;
  status: AccountStatus;
  emailVerified: boolean;
  role: RoleName;
  firstName: string;
  lastName: string;
  createdAt: string;
  lastLogin: string | null;
  // Student-specific
  studentId: string | null;
  dateOfBirth: string | null;
  fieldOfStudy: string | null;
  institution: string | null;
  additionalDegrees: string | null;
  avatarUrl: string | null;
  // Advanced profile
  location: string | null;
  willingHelp: string | null;
  seekingHelp: string | null;
  // Alumni-specific
  promo: string | null;
  /** true = demande dans registration_requests ; absent/false = compte users. */
  registrationRequest?: boolean;
}
