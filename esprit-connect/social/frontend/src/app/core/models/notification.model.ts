export interface Notification {
  id: number;
  type: 'LIKE' | 'COMMENT' | 'FOLLOW' | 'POLL_VOTE' | 'MENTION';
  postId: number | null;
  actorName: string;
  read: boolean;
  createdAt: string;
}
