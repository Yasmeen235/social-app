import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { CacheService } from '../../services/cache.service';

@Component({
  selector: 'app-post-details',
  templateUrl: './post-details.html',
  styleUrls: ['./post-details.css'],
  standalone: false
})
export class PostDetails implements OnInit {
  postId = '';
  post: any = null;
  comments: any[] = [];
  loading = true;
  error: string | null = null;

  newComment = '';
  postingComment = false;

  showEdit = false;
  showDeleteConfirm = false;
  showOptionsMenu = false;
  showShareModal = false;
  showLikesModal = false;
  isDeleting = false;

  isLiked = false;
  likesCount = 0;
  isSaved = false;



  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public auth: AuthService,
    private api: ApiService,
    private toastr: ToastrService,
    private cache: CacheService
  ) { }

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      this.postId = params.get('postId') || '';
      if (this.postId) this.loadPost();
    });

    if (typeof window !== 'undefined') {
      try {
        const saved = JSON.parse(localStorage.getItem('savedPosts') || '[]');
        this.isSaved = saved.includes(this.postId);
      } catch {
        this.isSaved = false;
      }
    }
  }

  loadPost() {
    if (typeof window === 'undefined' || !this.auth.token) {
      this.loading = false;
      return;
    }
    const CACHE_KEY_POST = `post_${this.postId}`;
    const CACHE_KEY_COMMENTS = `comments_${this.postId}`;

    const cachedPost = this.cache.getCache(CACHE_KEY_POST);
    const cachedComments = this.cache.getCache(CACHE_KEY_COMMENTS);

    if (cachedPost) {
      this.post = cachedPost;
      this.likesCount = cachedPost?.likes?.length || 0;
      this.isLiked = cachedPost?.likes?.includes(this.auth.user?._id) || false;
      this.loading = false;
    }
    if (cachedComments) this.comments = cachedComments;

    if (!cachedPost) this.loading = true;
    this.error = null;

    Promise.all([
      this.api.get(`/posts/${this.postId}`),
      this.api.get(`/posts/${this.postId}/comments`)
    ]).then(([postRes, commentsRes]) => {
      const postData = postRes.data?.post || postRes.data?.data?.post || postRes.data?.data || postRes.data;
      const commentsData = commentsRes.data?.comments || commentsRes.data?.data?.comments || commentsRes.data?.data || [];

      this.post = postData;
      this.likesCount = postData?.likes?.length || 0;
      this.isLiked = postData?.likes?.includes(this.auth.user?._id) || false;
      this.comments = commentsData;

      this.cache.setCache(CACHE_KEY_POST, postData, 30_000);
      this.cache.setCache(CACHE_KEY_COMMENTS, commentsData, 20_000);
    }).catch(() => {
      if (!cachedPost) this.error = 'Failed to load post details.';
    }).finally(() => {
      this.loading = false;
    });
  }

  get isOwner() {
    return this.post?.user?._id === this.auth.user?._id;
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  getRelativeTime(dateString: string) {
    if (!dateString) return '';
    const diff = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
    if (diff < 1) return 'just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  }

  goBack() {
    this.router.navigate(['/']);
  }

  async handleLikePost() {
    if (!this.auth.token) {
      this.toastr.info('Please login to like posts');
      return;
    }
    const wasLiked = this.isLiked;
    this.isLiked = !wasLiked;
    this.likesCount += wasLiked ? -1 : 1;

    try {
      const res = await this.api.put(`/posts/${this.postId}/like`);
      const updated = res.data?.data?.likes || res.data?.likes;
      if (updated) this.likesCount = updated.length;
    } catch {
      this.isLiked = wasLiked;
      this.likesCount += wasLiked ? 1 : -1;
    }
  }

  async handleSavePost() {
    if (!this.auth.token) {
      this.toastr.error('Please login to save posts');
      return;
    }
    const wasSaved = this.isSaved;
    this.isSaved = !wasSaved;

    try {
      const saved = JSON.parse(localStorage.getItem('savedPosts') || '[]');
      const updated = wasSaved ? saved.filter((id: string) => id !== this.postId) : [...saved, this.postId];
      localStorage.setItem('savedPosts', JSON.stringify(updated));
    } catch { }

    try {
      if (wasSaved) {
        // Toggle off (assuming backend handles toggle, or if it errors out we still have local state)
        await this.api.put(`/posts/${this.postId}/bookmark`);
      } else {
        await this.api.put(`/posts/${this.postId}/bookmark`);
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        this.isSaved = wasSaved;
        this.toastr.error('Please login to save posts');
        return;
      }
    }

    if (wasSaved) this.toastr.info('Post unsaved');
    else this.toastr.success('Post saved!');
  }

  async handleDeletePost() {
    this.isDeleting = true;
    try {
      await this.api.delete(`/posts/${this.postId}`);
      this.toastr.success('Post deleted');
      this.router.navigate(['/']);
    } catch {
      this.toastr.error('Failed to delete post');
    } finally {
      this.isDeleting = false;
      this.showDeleteConfirm = false;
    }
  }

  async handleCreateComment(e: Event) {
    if (e) e.preventDefault();
    if (!this.newComment.trim()) return;
    this.postingComment = true;

    try {
      const res = await this.api.post(`/posts/${this.postId}/comments`, { content: this.newComment });
      this.toastr.success('Comment posted!');
      const newCmt = res.data?.data?.comment || res.data?.comment || res.data?.data || {
        _id: Date.now().toString(),
        content: this.newComment,
        commentCreator: this.auth.user,
        createdAt: new Date().toISOString()
      };
      this.comments = [newCmt, ...this.comments];
      this.newComment = '';
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to post comment');
    } finally {
      this.postingComment = false;
    }
  }

  autoGrow(e: any) {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  }

  handleCommentDeleted(id: string) {
    this.comments = this.comments.filter(c => c._id !== id);
  }

  handleCommentUpdated(updated: any) {
    this.comments = this.comments.map(c => c._id === updated._id ? updated : c);
  }

  handlePostUpdated(updated: any) {
    this.post = updated;
    this.showEdit = false;
  }

  handleShareSuccess(newPost: any) {
    this.post = { ...this.post, sharesCount: (this.post.sharesCount || 0) + 1 };
    // Optionally push the new post to some feed or state if we have a global state
    this.showShareModal = false;
  }
}
