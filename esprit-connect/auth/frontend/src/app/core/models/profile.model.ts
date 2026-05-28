export type ProfileVisibility = 'PUBLIC' | 'PRIVATE' | 'ALUMNI_ONLY';

export interface Profile {
  id: number;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  promo: string | null;
  skills: string | null;
  bio: string | null;
  avatarUrl: string | null;
  visibility: ProfileVisibility;
  linkedinUrl: string | null;
  cvUrl: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  promo?: string | null;
  skills?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  visibility: ProfileVisibility;
  linkedinUrl?: string | null;
  cvUrl?: string | null;
}
