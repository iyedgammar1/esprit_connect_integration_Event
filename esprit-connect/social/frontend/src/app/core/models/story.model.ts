export interface Story {
  id: number;
  authorId: number;
  authorName: string;
  content?: string;
  mediaUrl?: string;
  backgroundColor?: string;
  createdAt: string;
}

export interface StoryGroup {
  authorId: number;
  authorName: string;
  stories: Story[];
  seen: boolean;
}
