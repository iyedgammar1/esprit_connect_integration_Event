export type PostType = 'TEXT' | 'IMAGE' | 'ARTICLE' | 'JOB_SHARE';

export interface PollOption {
  id: number;
  text: string;
  votes: number;
  percent: number;
}

export interface Poll {
  id: number;
  postId: number;
  question: string;
  totalVotes: number;
  myVoteOptionId?: number;
  expiresAt?: string;
  createdAt: string;
  options: PollOption[];
}

export interface Post {
  id: number;
  authorId: number;
  authorName: string;
  content: string;
  mediaUrl?: string;
  type: PostType;
  status: 'ACTIVE' | 'HIDDEN' | 'DELETED';
  tags: string[];
  commentCount: number;
  reactionCount: number;
  reactionSummary: Record<string, number>;
  currentUserReaction?: string;
  pinned: boolean;
  bookmarkedByMe: boolean;
  poll?: Poll;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePostRequest {
  content: string;
  mediaUrl?: string;
  type?: PostType;
  tags?: string[];
}

export interface UpdatePostRequest {
  content: string;
  mediaUrl?: string;
  type?: PostType;
  tags?: string[];
}

export interface StatsResponse {
  totalPosts: number;
  totalComments: number;
  totalReactions: number;
  totalUsers: number;
  totalReports: number;
  pendingReports: number;
  topUsers: { userId: number; userName: string; postCount: number }[];
  postsByType: Record<string, number>;
  reactionsByType: Record<string, number>;
  usersByRole: Record<string, number>;
  postsTimeline: { date: string; count: number }[];
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
