import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-comment-card',
  templateUrl: './comment-card.html',
  styleUrls: ['./comment-card.css'],
  standalone: false
})
export class CommentCard implements OnInit {
  @Input() comment: any;
  @Input() postId: string = '';
  @Output() deleted = new EventEmitter<string>();
  @Output() updated = new EventEmitter<any>();

  isEditing = false;
  editContent = '';
  isUpdating = false;
  isDeleting = false;
  showConfirm = false;

  isLiked = false;
  likesCount = 0;

  showReplyBox = false;
  replyText = '';
  postingReply = false;
  replies: any[] = [];
  showReplies = false;

  showConfirmReplyDelete = false;
  replyToDelete: string | null = null;
  deletingReply = false;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.isLiked = this.comment?.likes?.includes(this.auth.user?._id) || false;
    this.likesCount = this.comment?.likes?.length || 0;
    this.replies = this.comment?.replies || [];
  }

  get creator() {
    return this.comment?.commentCreator || this.comment?.user || {};
  }

  get isOwner() {
    return this.creator?._id === this.auth.user?._id;
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  formatTime(dateStr?: string) {
    if (!dateStr) return '';
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
    if (diff < 1) return 'just now';
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  }

  async handleCommentLike() {
    const wasLiked = this.isLiked;
    this.isLiked = !wasLiked;
    this.likesCount += wasLiked ? -1 : 1;
    try {
      await this.api.put(`/posts/${this.postId}/comments/${this.comment._id}/like`);
    } catch {
      this.isLiked = wasLiked;
      this.likesCount += wasLiked ? 1 : -1;
    }
  }

  startEdit() {
    this.editContent = this.comment.content;
    this.isEditing = true;
  }

  cancelEdit() {
    this.isEditing = false;
  }

  async handleUpdate() {
    if (!this.editContent.trim() || this.editContent === this.comment.content) {
      this.isEditing = false;
      return;
    }
    this.isUpdating = true;
    try {
      const res = await this.api.put(`/posts/${this.postId}/comments/${this.comment._id}`, { content: this.editContent });
      const upCmt = res.data?.comment || res.data?.data?.comment || res.data?.data || { ...this.comment, content: this.editContent };
      this.toastr.success('Comment updated!');
      this.updated.emit(upCmt);
      this.isEditing = false;
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to update comment');
    } finally {
      this.isUpdating = false;
    }
  }

  async handleDelete() {
    this.isDeleting = true;
    try {
      await this.api.delete(`/posts/${this.postId}/comments/${this.comment._id}`);
      this.toastr.success('Comment removed');
      this.deleted.emit(this.comment._id);
    } catch (err: any) {
      this.toastr.error('Failed to delete comment');
    } finally {
      this.isDeleting = false;
      this.showConfirm = false;
    }
  }

  async handlePostReply(e?: Event) {
    if (e) e.preventDefault();
    if (!this.replyText.trim()) return;
    this.postingReply = true;
    try {
      const res = await this.api.post(`/posts/${this.postId}/comments/${this.comment._id}/replies`, { content: this.replyText });
      const newReply = res.data?.data?.reply || res.data?.reply || res.data?.data || {
        _id: Date.now().toString(),
        content: this.replyText,
        commentCreator: this.auth.user,
        createdAt: new Date().toISOString(),
      };
      this.replies = [...this.replies, newReply];
      this.replyText = '';
      this.showReplyBox = false;
      this.showReplies = true;
      this.toastr.success('Reply posted!');
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to post reply');
    } finally {
      this.postingReply = false;
    }
  }

  // Reply operations
  isReplyOwner(reply: any) {
    const repCreator = reply.commentCreator || reply.user || {};
    return repCreator._id === this.auth.user?._id;
  }

  getReplyInitial(reply: any) {
    const repCreator = reply.commentCreator || reply.user || {};
    return this.getInitial(repCreator.name || repCreator.username);
  }

  hasLikedReply(reply: any) {
    return reply.likes?.includes(this.auth.user?._id);
  }

  async handleReplyLike(reply: any) {
    const wasLiked = this.hasLikedReply(reply);
    reply.likes = wasLiked
      ? (reply.likes || []).filter((id: string) => id !== this.auth.user?._id)
      : [...(reply.likes || []), this.auth.user?._id];

    try {
      await this.api.put(`/posts/${this.postId}/comments/${this.comment._id}/replies/${reply._id}/like`);
    } catch {
      // rollback
      reply.likes = wasLiked
        ? [...(reply.likes || []), this.auth.user?._id]
        : (reply.likes || []).filter((id: string) => id !== this.auth.user?._id);
    }
  }

  confirmDeleteReply(id: string) {
    this.replyToDelete = id;
    this.showConfirmReplyDelete = true;
  }

  async handleDeleteReply() {
    if (!this.replyToDelete) return;
    try {
      await this.api.delete(`/posts/${this.postId}/comments/${this.comment._id}/replies/${this.replyToDelete}`);
      this.replies = this.replies.filter(r => r._id !== this.replyToDelete);
    } catch {
      this.toastr.error('Failed to delete reply');
    } finally {
      this.showConfirmReplyDelete = false;
      this.replyToDelete = null;
    }
  }
}
