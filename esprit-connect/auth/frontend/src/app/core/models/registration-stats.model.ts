import type { UserAdmin } from './user-admin.model';

export interface UserRegistrationStats {
  totalUsers: number;
  usersByStatus: Record<string, number>;
  usersByRole: Record<string, number>;
  pendingAdminReview?: number;
}

export interface PendingRegistrations {
  pendingCount: number;
  recentPending: UserAdmin[];
}
