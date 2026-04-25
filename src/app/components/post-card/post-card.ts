import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-post-card',
  templateUrl: './post-card.html',
  styleUrls: ['./post-card.css'],
  standalone: false
})
export class PostCard implements OnInit {
  @Input() post: any;
  @Input() simplified = false;
  @Output() deleted = new EventEmitter<string>();
  @Output() updated = new EventEmitter<any>();

  showComments = false;
  comments: any[] = [];
  loadingComments = false;
  commentText = '';
  submittingComment = false;
  page = 1;
  hasMoreComments = true;
  loadingMoreComments = false;

  showActionsMenu = false;
  isEditOpen = false;
  isConfirmDeleteOpen = false;
  deleting = false;

  showShareMenu = false;
  showLikesModal = false;
  isShareModalOpen = false;

  isSaved = false;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private router: Router,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.comments = this.post?.comments || [];
    this.isSaved = this.post?.saved || false;
    if (!this.post?.saved && typeof window !== 'undefined') {
      try {
        const savedIds = JSON.parse(localStorage.getItem('savedPosts') || '[]');
        this.isSaved = savedIds.includes(this.post?._id);
      } catch { }
    }
  }

  get isLiked() {
    return this.post?.likes?.includes(this.auth.user?._id) || false;
  }

  get isAuthor() {
    const authorId = typeof this.post?.user === 'object' ? this.post?.user?._id : this.post?.user;
    return authorId === this.auth.user?._id;
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  formatTime(dateStr?: string) {
    return this.getRelativeTime(dateStr);
  }

  getRelativeTime(dateStr?: string) {
    if (!dateStr) return '';
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diff < 1) return 'just now';
    if (diff < 60) return `${diff}m`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h`;
    if (diff < 43200) return `${Math.floor(diff / 1440)}d`;
    return `${Math.floor(diff / 43200)}mo`;
  }

  getPrivacyIcon(privacy?: any) {
    const p = typeof privacy === 'string' ? privacy.toLowerCase() : '';
    if (p === 'private' || p === 'onlyme') return 'lock';
    if (p === 'followers') return 'users';
    return 'globe';
  }

  getPrivacyLabel(privacy?: any) {
    const p = typeof privacy === 'string' ? privacy.toLowerCase() : '';
    if (p === 'private' || p === 'onlyme') return 'Only me';
    if (p === 'followers') return 'Followers';
    return 'Public';
  }

  getSharesCount() {
    return this.post?.shares?.length || this.post?.sharesCount || 0;
  }

  getCommentsCount() {
    if (this.post?.commentsCount != null) return this.post.commentsCount;
    if (this.post?.comments_count != null) return this.post.comments_count;
    if (this.post?.commentCount != null) return this.post.commentCount;
    if (Array.isArray(this.post?.comments) && this.post.comments.length > 0) return this.post.comments.length;
    return 0;
  }

  getSharedPost() {
    const sp = this.post?.sharedPost || this.post?.originalPost || this.post?.parentPost || this.post?.post;
    if (!sp || typeof sp !== 'object') return null;
    return sp;
  }

  async handleLike() {
    if (!this.auth.token) {
      this.toastr.info('Please login to like posts');
      return;
    }
    const wasLiked = this.isLiked;
    const currentLikes = this.post.likes || [];

    // optimistic update
    this.post = {
      ...this.post,
      likes: wasLiked
        ? currentLikes.filter((id: string) => id !== this.auth.user?._id)
        : [...currentLikes, this.auth.user?._id]
    };
    this.updated.emit(this.post);

    try {
      await this.api.put(`/posts/${this.post._id}/like`);
    } catch (err) {
      // rollback
      this.post = { ...this.post, likes: currentLikes };
      this.updated.emit(this.post);
    }
  }

  async handleSave() {
    if (!this.auth.token) {
      this.toastr.error('Please login to save posts');
      return;
    }
    const wasSaved = this.isSaved;
    this.isSaved = !wasSaved;

    try {
      const saved = JSON.parse(localStorage.getItem('savedPosts') || '[]');
      const updated = wasSaved ? saved.filter((id: string) => id !== this.post._id) : [...saved, this.post._id];
      localStorage.setItem('savedPosts', JSON.stringify(updated));
    } catch { }

    try {
      await this.api.put(`/posts/${this.post._id}/bookmark`);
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

  async handleDelete() {
    this.isConfirmDeleteOpen = false;
    this.deleting = true;
    try {
      await this.api.delete(`/posts/${this.post._id}`);
      this.toastr.success('Post deleted successfully');
      this.deleted.emit(this.post._id);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to delete post');
    } finally {
      this.deleting = false;
    }
  }

  handlePostEdited(editedPost: any) {
    this.post = { ...this.post, ...editedPost };
    this.updated.emit(this.post);
    this.isEditOpen = false;
  }

  toggleComments() {
    if (this.simplified) {
      this.router.navigate(['/posts', this.post._id]);
      return;
    }
    this.showComments = !this.showComments;
    if (this.showComments && this.comments.length === 0 && this.post.commentsCount > 0) {
      this.loadComments(1);
    }
  }

  async loadComments(pageNum = 1, append = false) {
    if (pageNum === 1) this.loadingComments = true;
    else this.loadingMoreComments = true;

    try {
      const res = await this.api.get(`/posts/${this.post._id}/comments?limit=5&page=${pageNum}`);
      const fetched = res.data?.comments || res.data?.data?.comments || (Array.isArray(res.data) ? res.data : []);

      const uniqueComments = append
        ? [...this.comments, ...fetched].reduce((acc, current) => {
          const x = acc.find((item: any) => item._id === current._id);
          if (!x) return acc.concat([current]);
          return acc;
        }, [])
        : fetched;

      this.comments = uniqueComments;
      this.post = { ...this.post, comments: uniqueComments, commentsCount: res.data?.total || uniqueComments.length };
      this.hasMoreComments = fetched.length === 5;
      this.page = pageNum;
    } catch (err) {
      // ignore
    } finally {
      this.loadingComments = false;
      this.loadingMoreComments = false;
    }
  }

  async handleAddComment() {
    if (!this.commentText.trim()) return;
    this.submittingComment = true;
    try {
      const res = await this.api.post(`/posts/${this.post._id}/comments`, { content: this.commentText });
      const newCmt = res.data?.comment || res.data?.data?.comment || res.data;

      this.comments = [newCmt, ...this.comments];
      this.post = { ...this.post, comments: this.comments, commentsCount: (this.post.commentsCount || 0) + 1 };
      this.commentText = '';
      this.updated.emit(this.post);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to add comment');
    } finally {
      this.submittingComment = false;
    }
  }

  handleCommentDeleted(commentId: string) {
    this.comments = this.comments.filter(c => c._id !== commentId);
    this.post = { ...this.post, comments: this.comments, commentsCount: Math.max(0, (this.post.commentsCount || 1) - 1) };
    this.updated.emit(this.post);
  }

  handleCommentUpdated(updatedCmt: any) {
    this.comments = this.comments.map(c => c._id === updatedCmt._id ? updatedCmt : c);
    this.post = { ...this.post, comments: this.comments };
    this.updated.emit(this.post);
  }

  shareOnFacebook() {
    const url = `${window.location.origin}/posts/${this.post._id}`;
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank');
    this.showShareMenu = false;
  }

  shareOnTwitter() {
    const url = `${window.location.origin}/posts/${this.post._id}`;
    const text = encodeURIComponent(`Check out this post on Linked-Posts!`);
    window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${text}`, '_blank');
    this.showShareMenu = false;
  }

  copyLink() {
    const url = `${window.location.origin}/posts/${this.post._id}`;
    navigator.clipboard.writeText(url).then(() => {
      this.toastr.success('Link copied to clipboard!');
      this.showShareMenu = false;
    });
  }

  navigateToPost(id?: string) {
    this.router.navigate(['/posts', id || this.post._id]);
  }

  handleShareSuccess(newPost: any) {
    // Optionally emit so parent can add this to the feed
    // this.updated.emit(newPost); // if we want the current post to update its share count
    // The feed will refresh or we can fetch again. For now, we do nothing.
    this.post = { ...this.post, sharesCount: (this.post.sharesCount || 0) + 1 };
    this.updated.emit(this.post);
  }
}
