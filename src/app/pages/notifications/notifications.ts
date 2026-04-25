import { Component, OnInit } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.html',
  styleUrls: ['./notifications.css'],
  standalone: false
})
export class Notifications implements OnInit {
  notifications: any[] = [];
  loading = true;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.fetchNotifications();
  }

  async fetchNotifications() {
    if (typeof window === 'undefined' || !this.auth.token) {
      this.loading = false;
      return;
    }
    this.loading = true;
    try {
      const res = await this.api.get('/notifications?limit=50');
      const data = res.data?.data?.notifications || res.data?.data || res.data?.notifications || [];
      this.notifications = Array.isArray(data) ? data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) : [];
    } catch (err) {
      this.toastr.error('Failed to load notifications');
    } finally {
      this.loading = false;
    }
  }

  get hasUnread(): boolean {
    return this.notifications.some(n => !n.isRead);
  }

  async markAsRead(id: string) {
    try {
      await this.api.patch(`/notifications/${id}/read`);
      this.notifications = this.notifications.map(n => n._id === id ? { ...n, isRead: true } : n);
    } catch (err) {
      // ignore
    }
  }

  async markAllRead() {
    try {
      await this.api.patch('/notifications/read-all');
      this.notifications = this.notifications.map(n => ({ ...n, isRead: true }));
      this.toastr.success('All marked as read');
    } catch (err) {
      this.toastr.error('Failed to mark all as read');
    }
  }

  getIconName(type: string) {
    switch (type?.toLowerCase()) {
      case 'like': return 'heart';
      case 'comment': return 'message-square';
      case 'follow': return 'user-plus';
      default: return 'bell';
    }
  }

  getIconColor(type: string) {
    switch (type?.toLowerCase()) {
      case 'like': return 'var(--error)';
      case 'comment': return 'var(--primary)';
      case 'follow': return 'var(--success)';
      default: return 'var(--text-secondary)';
    }
  }

  getIconFill(type: string) {
    switch (type?.toLowerCase()) {
      case 'like': return 'var(--error)';
      case 'comment': return 'var(--primary)';
      default: return 'none';
    }
  }
}
