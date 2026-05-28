export interface AuthResponse {
  token: string;
  type: string;
  userId: number;
  fullName: string;
  email: string;
  role: 'STUDENT' | 'ALUMNI' | 'RECRUITER' | 'ADMIN';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role?: string;
}

export interface Report {
  id: number;
  reporterId: number;
  reporterName: string;
  postId?: number;
  commentId?: number;
  reason: string;
  description?: string;
  status: 'PENDING' | 'REVIEWED' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
  resolvedAt?: string;
  resolvedByName?: string;
}
