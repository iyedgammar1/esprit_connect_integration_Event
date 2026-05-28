export interface Comment {
  id: number;
  postId: number;
  authorId: number;
  authorName: string;
  content: string;
  parentCommentId?: number;
  replies: Comment[];
  likeCount: number;
  likedByMe: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCommentRequest {
  content: string;
  parentCommentId?: number;
}
