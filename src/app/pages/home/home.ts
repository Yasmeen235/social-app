import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../services/api.service';
import { CacheService } from '../../services/cache.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
  standalone: false
})
export class Home implements OnInit {
  posts: any[] = [];
  loading = true;
  error: string | null = null;
  isCreateOpen = false;
  createModalMode: 'photo' | 'feeling' | null = null;

  page = 1;
  hasMore = true;
  loadingMore = false;
  readonly LIMIT = 10;
  readonly CACHE_KEY = 'home_posts_p1';

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private cache: CacheService
  ) { }

  ngOnInit() {
    const cached = this.cache.getCache(this.CACHE_KEY);
    if (cached && cached.length > 0) {
      this.posts = cached;
      this.loading = false;
      this.fetchPosts(1, false, true);
    } else {
      this.fetchPosts(1, false);
    }
  }

  async fetchPosts(pageNum = 1, append = false, silent = false) {
    if (typeof window === 'undefined' || !this.auth.token) {
      if (!silent) this.loading = false;
      return;
    }
    if (pageNum === 1 && !silent) this.loading = true;
    else if (pageNum > 1) this.loadingMore = true;
    this.error = null;

    try {
      const res = await this.api.get(`/posts?limit=${this.LIMIT}&page=${pageNum}`);
      const data = res.data;
      const fetched = data?.posts || data?.data?.posts || data?.results?.posts || (Array.isArray(data?.data) ? data.data : null) || (Array.isArray(data) ? data : []);

      if (append) {
        this.posts = [...this.posts, ...fetched];
      } else {
        this.posts = fetched;
        if (pageNum === 1) this.cache.setCache(this.CACHE_KEY, fetched);
      }
      this.hasMore = fetched.length === this.LIMIT;
    } catch (err) {
      if (!silent) this.error = 'Failed to load posts. Please try again.';
    } finally {
      this.loading = false;
      this.loadingMore = false;
    }
  }

  loadMore() {
    this.page++;
    this.fetchPosts(this.page, true);
  }

  handlePostDeleted(postId: string) {
    this.posts = this.posts.filter(p => p._id !== postId);
  }

  handlePostUpdated(updatedPost: any) {
    this.posts = this.posts.map(p => p._id === updatedPost._id ? updatedPost : p);
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  openCreateModal(mode: 'photo' | 'feeling' | null = null) {
    this.createModalMode = mode;
    this.isCreateOpen = true;
  }

  closeCreateModal() {
    this.isCreateOpen = false;
  }

  onPostCreated(newPost: any) {
    this.posts.unshift(newPost);
    this.isCreateOpen = false;
  }

  dummyArray = [1, 2, 3];
}
