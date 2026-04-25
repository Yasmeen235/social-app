import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.html',
  styleUrls: ['./navbar.css'],
  standalone: false
})
export class Navbar implements OnInit, OnDestroy {
  isMobileOpen = false;
  showCreate = false;
  unreadCount = 0;
  private intervalId: any;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    public router: Router
  ) { }

  ngOnInit() {
    this.fetchUnread();
    if (typeof window !== 'undefined') {
      this.intervalId = setInterval(() => this.fetchUnread(), 60000);
    }
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  async fetchUnread() {
    if (!this.auth.token) return;
    try {
      const res = await this.api.get('/notifications/unread-count');
      const count = res.data?.data?.count ?? res.data?.count ?? 0;
      this.unreadCount = count;
    } catch (e) {
      // ignore
    }
  }

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  getInitial(name?: string): string {
    if (!name) return '?';
    return name.trim()[0].toUpperCase();
  }

  toggleMobileMenu() {
    this.isMobileOpen = !this.isMobileOpen;
  }

  closeMobileMenu() {
    this.isMobileOpen = false;
  }

  openCreatePost() {
    this.showCreate = true;
    this.isMobileOpen = false;
  }

  closeCreatePost() {
    this.showCreate = false;
  }

  onPostCreated() {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }
}
