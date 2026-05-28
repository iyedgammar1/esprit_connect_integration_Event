export interface UserProfile {
  userId: number;
  fullName: string;
  email: string;
  role: string;
  createdAt: string;
  postCount: number;
  followersCount: number;
  followingCount: number;
  followedByMe: boolean;
}
