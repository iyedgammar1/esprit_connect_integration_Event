import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { Post } from '../../core/models/post.model';
import { Story, StoryGroup } from '../../core/models/story.model';
import { PostService } from '../../core/services/post.service';
import { AuthService } from '../../core/services/auth.service';
import { StoryService } from '../../core/services/story.service';
import { PostCardComponent } from '../../shared/components/post-card.component';
import { CreatePostComponent } from '../../shared/components/create-post.component';
import { StoryCreatorComponent } from '../../shared/components/story-creator.component';
import { StoryViewerComponent } from '../../shared/components/story-viewer.component';

export const FEED_FILTERS = [
  { key: '',           label: 'Tout',     icon: 'bi-infinity',          color: '#ED1C24', bg: '#FFF0F0' },
  { key: 'ARTICLE',   label: 'Articles', icon: 'bi-file-richtext-fill', color: '#7c3aed', bg: '#f5f3ff' },
  { key: 'JOB_SHARE', label: 'Emplois',  icon: 'bi-building-fill',     color: '#d97706', bg: '#fffbeb' },
  { key: 'TEXT',      label: 'Posts',    icon: 'bi-chat-dots-fill',    color: '#0284c7', bg: '#f0f9ff' },
];

@Component({
  selector: 'app-feed',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    PostCardComponent, CreatePostComponent,
    StoryCreatorComponent, StoryViewerComponent
  ],
  templateUrl: './feed.component.html'
})
export class FeedComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('scrollSentinel') sentinel!: ElementRef<HTMLDivElement>;
  @ViewChild('searchInput') searchInputEl!: ElementRef<HTMLInputElement>;

  posts: Post[] = [];
  page = 0;
  totalPages = 1;
  loading = false;
  loadingMore = false;
  searchKeyword = '';
  activeTag = '';
  activeFilter = '';

  // Autocomplete
  suggestions: string[] = [];
  showSuggestions = false;
  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  // Stories
  storyGroups: StoryGroup[] = [];
  showStoryCreator = false;
  showStoryViewer = false;
  viewerGroupIndex = 0;

  private observer: IntersectionObserver | null = null;
  private filterMode = false;

  readonly filters = FEED_FILTERS;

  constructor(
    public postService: PostService,
    public authService: AuthService,
    private storyService: StoryService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  openResources(): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4203/?${params.toString()}`;
  }

  openEvents(path: string = '/events'): void {
    const params = this.buildModuleSessionParams();
    if (!params) return;
    window.location.href = `http://localhost:4204${path}?${params.toString()}`;
  }

  ngOnInit(): void {
    const filterParam = this.route.snapshot.queryParamMap.get('filter');
    if (filterParam) {
      this.activeFilter = filterParam;
      this.filterMode = false; // type filter still allows infinite scroll
    }
    this.loadFeed();
    this.loadStories();
    this.searchSub = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(kw => {
        if (!kw.trim() || kw.length < 2) { this.suggestions = []; return []; }
        return this.postService.search(kw, 0, 5);
      })
    ).subscribe({
      next: (res: any) => {
        if (!res?.content) return;
        const tags = new Set<string>();
        (res.content as Post[]).forEach(p => (p.tags || []).forEach(t => tags.add(t)));
        this.suggestions = [
          ...Array.from(tags).slice(0, 4),
          ...(res.content as Post[]).slice(0, 3).map((p: Post) =>
            p.content.slice(0, 50) + (p.content.length > 50 ? '…' : ''))
        ].slice(0, 6);
        this.showSuggestions = this.suggestions.length > 0;
      },
      error: () => {}
    });
  }

  ngAfterViewInit(): void { this.setupObserver(); }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.searchSub?.unsubscribe();
  }

  // ── Infinite scroll ────────────────────────────────────────────

  get hasMore(): boolean { return this.page < this.totalPages - 1; }

  private setupObserver(): void {
    this.observer = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !this.loadingMore && !this.loading && this.hasMore && !this.filterMode) {
        this.loadNextPage();
      }
    }, { threshold: 0.1 });
    if (this.sentinel) this.observer.observe(this.sentinel.nativeElement);
  }

  private loadNextPage(): void {
    this.page++;
    this.loadingMore = true;
    this.postService.getFeed(this.page, 10, this.activeFilter || undefined).subscribe({
      next: res => {
        this.posts = [...this.posts, ...res.content];
        this.totalPages = res.totalPages;
        this.loadingMore = false;
      },
      error: () => { this.loadingMore = false; this.page--; }
    });
  }

  // ── Feed ──────────────────────────────────────────────────────

  loadFeed(): void {
    this.page = 0;
    this.filterMode = false;
    this.loading = true;
    this.postService.getFeed(0, 10, this.activeFilter || undefined).subscribe({
      next: res => { this.posts = res.content; this.totalPages = res.totalPages; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  setFilter(key: string): void {
    this.activeFilter = key;
    this.activeTag = '';
    this.searchKeyword = '';
    this.filterMode = false; // type filter allows infinite scroll
    this.loadFeed();
  }

  onSearchInput(): void {
    this.searchSubject.next(this.searchKeyword);
    if (!this.searchKeyword.trim()) {
      this.showSuggestions = false;
      this.suggestions = [];
      this.loadFeed();
    }
  }

  onSearch(): void {
    this.showSuggestions = false;
    if (!this.searchKeyword.trim()) { this.loadFeed(); return; }
    this.filterMode = true;
    this.loading = true;
    this.postService.search(this.searchKeyword).subscribe({
      next: res => { this.posts = res.content; this.totalPages = res.totalPages; this.loading = false; }
    });
  }

  pickSuggestion(s: string): void {
    this.showSuggestions = false;
    if (s.length < 30) {
      this.activeTag = s;
      this.filterByTag(s);
    } else {
      this.searchKeyword = s.replace('…', '');
      this.onSearch();
    }
  }

  filterByTag(tag: string): void {
    this.activeTag = tag;
    this.activeFilter = '';
    this.filterMode = true;
    this.loading = true;
    this.postService.getByTag(tag).subscribe({
      next: res => { this.posts = res.content; this.totalPages = res.totalPages; this.loading = false; }
    });
  }

  clearFilters(): void {
    this.activeTag = '';
    this.activeFilter = '';
    this.searchKeyword = '';
    this.filterMode = false;
    this.loadFeed();
  }

  onPostCreated(newPost: Post): void { this.posts.unshift(newPost); }
  onPostDeleted(postId: number): void { this.posts = this.posts.filter(p => p.id !== postId); }

  // ── Stories ───────────────────────────────────────────────────

  loadStories(): void {
    this.storyService.getActiveStories().subscribe({
      next: stories => { this.storyGroups = this.groupStories(stories); },
      error: () => {}
    });
  }

  private groupStories(stories: Story[]): StoryGroup[] {
    const map = new Map<number, StoryGroup>();
    const seen: number[] = JSON.parse(localStorage.getItem('esp_seen_stories') || '[]');
    for (const s of stories) {
      if (!map.has(s.authorId)) {
        map.set(s.authorId, { authorId: s.authorId, authorName: s.authorName, stories: [], seen: seen.includes(s.authorId) });
      }
      map.get(s.authorId)!.stories.push(s);
    }
    return Array.from(map.values());
  }

  openStoryCreator(): void { this.showStoryCreator = true; }
  onStoryCreated(_: Story): void { this.showStoryCreator = false; this.loadStories(); }
  openViewer(gi: number): void { this.viewerGroupIndex = gi; this.showStoryViewer = true; }
  onViewerClosed(): void { this.showStoryViewer = false; this.loadStories(); }
  hasMyStory(): boolean {
    const me = this.authService.getCurrentUser();
    return !!me && this.storyGroups.some(g => g.authorId === me.userId);
  }

  // ── Sidebar ───────────────────────────────────────────────────

  openMenus: Record<string, boolean> = {};
  toggleMenu(key: string): void { this.openMenus[key] = !this.openMenus[key]; }

  readonly recentJobs = [
    { title: 'Développeur Frontend Angular', company: 'TechCorp Tunisia', logo: 'TC', type: 'CDI' },
    { title: 'Ingénieur DevOps',             company: 'Sofrecom',          logo: 'SF', type: 'CDI' },
    { title: 'Data Scientist',               company: 'Orange Tunisia',    logo: 'OT', type: 'Stage' },
    { title: 'UX/UI Designer',               company: 'Esprit School',     logo: 'ES', type: 'CDI' },
  ];

  readonly recentMembers = [
    { name: 'Ahmed B.', cls: 'av-a' }, { name: 'Sara M.',  cls: 'av-s' },
    { name: 'Khalil T.', cls: 'av-k' }, { name: 'Nour R.', cls: 'av-n' },
    { name: 'Aziz L.',  cls: 'av-a' }, { name: 'Fatma Z.', cls: 'av-f' },
    { name: 'Rami C.',  cls: 'av-r' }, { name: 'Ines W.',  cls: 'av-i' },
  ];

  get onlineUsers(): {name: string, cls: string}[] {
    return this.storyGroups.length > 0
      ? this.storyGroups.map(g => ({ name: g.authorName, cls: 'av-' + g.authorName.charAt(0).toLowerCase() }))
      : this.placeholderStories.map(p => ({ name: p.name, cls: p.cls }));
  }

  readonly placeholderStories = [
    { name: 'Alice',  letter: 'A', cls: 'av-a' },
    { name: 'Brahim', letter: 'B', cls: 'av-b' },
    { name: 'Cyrine', letter: 'C', cls: 'av-c' },
    { name: 'Dali',   letter: 'D', cls: 'av-d' },
    { name: 'Emna',   letter: 'E', cls: 'av-e' },
  ];

  get trendingTags(): string[] {
    const tagCount: Record<string, number> = {};
    this.posts.forEach(p => (p.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    return Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag]) => tag);
  }

  getAvatarClass(name: string): string { return 'av-' + (name || 'U').charAt(0).toLowerCase(); }

  private buildModuleSessionParams(): URLSearchParams | null {
    const token = this.authService.getToken();
    if (!token) {
      this.router.navigate(['/login']);
      return null;
    }
    const user = this.authService.getCurrentUser();
    const role = user?.role ?? 'STUDENT';
    const email = user?.email ?? '';
    const fullName = user?.fullName ?? '';
    const userId = String(user?.userId ?? '');
    return new URLSearchParams({
      token,
      role,
      email,
      fullName,
      userId,
      user: JSON.stringify({ role, email, fullName, userId })
    });
  }
}
