import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Post } from '../../core/models/post.model';
import { Comment } from '../../core/models/comment.model';
import { PostService } from '../../core/services/post.service';
import { CommentService } from '../../core/services/comment.service';
import { AuthService } from '../../core/services/auth.service';
import { ReportService } from '../../core/services/report.service';
import { ToastService } from '../../core/services/toast.service';
import { AiSummaryService } from '../../core/services/ai-summary.service';
import { AiService } from '../../core/services/ai.service';
import { PollService } from '../../core/services/poll.service';
import { BookmarkService } from '../../core/services/bookmark.service';
import { CommentReactionService } from '../../core/services/comment-reaction.service';

const REACTION_EMOJIS: Record<string, string> = {
  LIKE: '👍', LOVE: '❤️', HAHA: '😂', WOW: '😮', SAD: '😢', ANGRY: '😠', CONGRATS: '🎉', SUPPORT: '💪'
};
const REACTION_LABELS: Record<string, string> = {
  LIKE: 'J\'aime', LOVE: 'J\'adore', HAHA: 'Haha', WOW: 'Wow', SAD: 'Triste', ANGRY: 'Grrr', CONGRATS: 'Félicitation', SUPPORT: 'Encouragement'
};

@Component({
  selector: 'app-post-card',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe, RouterModule],
  templateUrl: './post-card.component.html'
})
export class PostCardComponent implements OnInit {
  @Input() post!: Post;
  @Output() tagClicked = new EventEmitter<string>();
  @Output() postDeleted = new EventEmitter<number>();

  comments: Comment[] = [];
  showComments = false;
  showReactionPicker = false;
  newComment = '';
  editMode = false;
  editContent = '';
  loadingComments = false;
  submittingComment = false;
  reportReason = '';
  showReportModal = false;
  editingCommentId: number | null = null;
  editingContent = '';
  savingComment = false;
  replyingToId: number | null = null;
  replyContent = '';
  submittingReply = false;

  readonly reactionEmojis = REACTION_EMOJIS;
  readonly reactionLabels = REACTION_LABELS;
  readonly reactionTypes = Object.keys(REACTION_EMOJIS);

  expanded = false;
  showReader = false;
  readonly TRUNCATE_LEN = 280;

  constructor(
    private postService: PostService,
    private commentService: CommentService,
    private reportService: ReportService,
    private toastSvc: ToastService,
    private aiSummary: AiSummaryService,
    private aiService: AiService,
    private pollService: PollService,
    private commentReactionService: CommentReactionService,
    private bookmarkService: BookmarkService,
    public authService: AuthService
  ) {}

  get isLongPost(): boolean {
    return (this.post.content?.length || 0) > 200;
  }

  openAiSummary(): void {
    this.aiSummary.open(this.post.content, this.post.authorName);
  }

  translatedText: string | null = null;
  translatedTarget: 'fr' | 'en' | 'ar' = 'en';
  translating = false;

  get displayContent(): string {
    return this.translatedText ?? this.post.content;
  }

  toggleTranslate(target: 'fr' | 'en' | 'ar' = 'en'): void {
    if (this.translatedText && this.translatedTarget === target) {
      this.translatedText = null;
      return;
    }
    if (this.translating) return;
    this.translating = true;
    this.translatedTarget = target;
    this.aiService.translate(this.post.content, target).subscribe({
      next: r => {
        this.translatedText = (r.text || '').trim();
        this.translating = false;
      },
      error: () => {
        this.translating = false;
        this.toastSvc.error('Traduction impossible — Ollama est-il lancé ?');
      }
    });
  }

  ngOnInit(): void {}

  get isOwner(): boolean {
    return this.authService.getCurrentUser()?.userId === this.post.authorId;
  }

  get isAdmin(): boolean {
    return this.authService.isAdmin();
  }

  // --- Réactions ---

  react(type: string): void {
    this.showReactionPicker = false;
    this.postService.react(this.post.id, type).subscribe({
      next: res => {
        if (!res) {
          // Toggle off
          this.post.currentUserReaction = undefined;
        } else {
          this.post.currentUserReaction = res.type;
        }
        this.reloadPost();
      }
    });
  }

  currentReactionEmoji(): string {
    return this.post.currentUserReaction
      ? REACTION_EMOJIS[this.post.currentUserReaction] || '👍'
      : '👍';
  }

  // --- Commentaires ---

  toggleComments(): void {
    this.showComments = !this.showComments;
    if (this.showComments && this.comments.length === 0) {
      this.loadComments();
    }
  }

  loadComments(): void {
    this.loadingComments = true;
    this.commentService.getComments(this.post.id).subscribe({
      next: res => {
        this.comments = res.content;
        this.loadingComments = false;
      }
    });
  }

  addComment(): void {
    if (!this.newComment.trim()) return;
    this.submittingComment = true;
    this.commentService.addComment(this.post.id, { content: this.newComment }).subscribe({
      next: comment => {
        this.comments.unshift(comment);
        this.post.commentCount++;
        this.newComment = '';
        this.submittingComment = false;
      }
    });
  }

  // --- Répondre à un commentaire ---

  startReply(comment: Comment): void {
    this.replyingToId = comment.id;
    this.replyContent = '';
  }

  cancelReply(): void {
    this.replyingToId = null;
    this.replyContent = '';
  }

  submitReply(parentComment: Comment): void {
    if (!this.replyContent.trim()) return;
    this.submittingReply = true;
    this.commentService.addComment(this.post.id, {
      content: this.replyContent,
      parentCommentId: parentComment.id
    }).subscribe({
      next: reply => {
        if (!parentComment.replies) parentComment.replies = [];
        parentComment.replies.push(reply);
        this.post.commentCount++;
        this.replyingToId = null;
        this.replyContent = '';
        this.submittingReply = false;
      },
      error: () => { this.submittingReply = false; }
    });
  }

  // --- Like commentaire ---

  toggleCommentLike(comment: Comment): void {
    this.commentReactionService.toggleLike(comment.id).subscribe({
      next: res => {
        comment.likedByMe = res.liked;
        comment.likeCount = res.likeCount;
      }
    });
  }

  deleteComment(comment: Comment): void {
    if (!confirm('Supprimer ce commentaire ?')) return;
    this.commentService.deleteComment(this.post.id, comment.id).subscribe({
      next: () => {
        this.comments = this.comments.filter(c => c.id !== comment.id);
        this.post.commentCount--;
      }
    });
  }

  startEditComment(comment: Comment): void {
    this.editingCommentId = comment.id;
    this.editingContent = comment.content;
  }

  cancelEditComment(): void {
    this.editingCommentId = null;
    this.editingContent = '';
  }

  saveEditComment(comment: Comment): void {
    if (!this.editingContent.trim()) return;
    this.savingComment = true;
    this.commentService.updateComment(this.post.id, comment.id, this.editingContent.trim()).subscribe({
      next: updated => {
        const idx = this.comments.findIndex(c => c.id === comment.id);
        if (idx !== -1) this.comments[idx] = updated;
        this.editingCommentId = null;
        this.editingContent = '';
        this.savingComment = false;
      },
      error: () => { this.savingComment = false; }
    });
  }

  // --- Edition du post ---

  startEdit(): void {
    this.editContent = this.post.content;
    this.editMode = true;
  }

  saveEdit(): void {
    this.postService.updatePost(this.post.id, {
      content: this.editContent,
      mediaUrl: this.post.mediaUrl
    }).subscribe({
      next: updated => {
        this.post.content = updated.content;
        this.editMode = false;
      }
    });
  }

  // --- Suppression ---

  deletePost(): void {
    if (!confirm('Supprimer cette publication et tous ses commentaires ?')) return;
    this.postService.deletePost(this.post.id).subscribe({
      next: () => this.postDeleted.emit(this.post.id)
    });
  }

  // --- Signalement ---

  submitReport(): void {
    if (!this.reportReason) return;
    this.reportService.reportPost(this.post.id, this.reportReason).subscribe({
      next: () => {
        this.showReportModal = false;
        this.reportReason = '';
        this.toastSvc.success('Signalement envoyé, merci !');
      },
      error: err => {
        this.toastSvc.error(err.error?.error || 'Erreur lors du signalement');
        this.showReportModal = false;
      }
    });
  }

  sharePost(): void {
    const url = `${window.location.origin}/posts/${this.post.id}`;
    navigator.clipboard.writeText(url).then(
      () => this.toastSvc.success('Lien copié dans le presse-papiers !'),
      () => this.toastSvc.error('Impossible de copier le lien')
    );
  }

  // --- Épingler ---

  togglePin(): void {
    this.postService.togglePin(this.post.id).subscribe({
      next: updated => {
        this.post.pinned = updated.pinned;
        this.toastSvc.success(updated.pinned ? 'Post épinglé sur votre profil' : 'Post désépinglé');
      }
    });
  }

  // --- Sondage ---

  votePoll(optionId: number): void {
    if (this.post.poll?.myVoteOptionId) return;
    this.pollService.vote(this.post.id, optionId).subscribe({
      next: poll => {
        this.post.poll = poll as any;
      },
      error: err => this.toastSvc.error(err.error?.error || 'Erreur lors du vote')
    });
  }

  // --- @Mentions ---

  renderContent(text: string): string {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/@(\w+)/g, '<span class="mention">@$1</span>')
      .replace(/#(\w+)/g, '<span class="hashtag-inline">#$1</span>');
  }

  // --- Helpers ---

  getAvatarClass(name: string): string {
    return 'av-' + (name || 'U').charAt(0).toLowerCase();
  }

  getTopReactions(): [string, number][] {
    if (!this.post.reactionSummary) return [];
    return Object.entries(this.post.reactionSummary)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }

  private reloadPost(): void {
    this.postService.getPost(this.post.id).subscribe(p => { this.post = p; });
  }

  onTagClick(tag: string): void {
    this.tagClicked.emit(tag);
  }

  formatCount(n: number): string {
    if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
    return n.toString();
  }

  isImageUrl(url: string): boolean {
    return !url.match(/\.(mp4|webm|ogg)(\?.*)?$/i);
  }

  get isBookmarked(): boolean {
    return this.post.bookmarkedByMe;
  }

  toggleBookmark(): void {
    this.bookmarkService.toggle(this.post.id).subscribe({
      next: res => {
        this.post.bookmarkedByMe = res.bookmarked;
        if (res.bookmarked) {
          this.toastSvc.success('Publication enregistrée dans vos favoris');
        } else {
          this.toastSvc.info('Publication retirée des favoris');
        }
      },
      error: () => this.toastSvc.error('Erreur lors de la mise à jour des favoris')
    });
  }
}
