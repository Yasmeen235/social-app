import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-suggested-friends',
  templateUrl: './suggested-friends.html',
  styleUrls: ['./suggested-friends.css'],
  standalone: false
})
export class SuggestedFriends implements OnInit {
  users: any[] = [];
  loading = true;
  followingMap: { [key: string]: boolean } = {};
  searchQuery = '';
  total = 0;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private router: Router
  ) { }

  ngOnInit() {
    this.fetchSuggestedUsers();
  }

  buildMap(list: any[], followingIds: any[]) {
    const map: { [key: string]: boolean } = {};
    list.forEach(u => {
      map[u._id] = Array.isArray(followingIds) && followingIds.some(
        (f: any) => (typeof f === 'object' ? f._id : f) === u._id
      );
    });
    return map;
  }

  async fetchSuggestedUsers() {
    if (typeof window === 'undefined' || !this.auth.token) {
      this.loading = false;
      return;
    }
    this.loading = true;
    try {
      const res = await this.api.get('/users/suggestions?limit=5&page=1');
      const data = res.data;
      const fetched = data?.data?.suggestions || data?.suggestions || data?.data?.users || data?.users || (Array.isArray(data?.data) ? data.data : null) || (Array.isArray(data) ? data : []);
      const count = data?.data?.total || data?.total || data?.count || fetched?.length || 0;

      const filtered = Array.isArray(fetched)
        ? fetched.filter(u => u._id !== this.auth.user?._id)
        : [];

      this.users = filtered;
      this.total = count;
      this.followingMap = this.buildMap(filtered, this.auth.user?.following || []);
    } catch (err) {
      console.error('Failed to fetch suggested users', err);
    } finally {
      this.loading = false;
    }
  }

  async handleFollow(targetUserId: string) {
    const wasFollowing = this.followingMap[targetUserId];

    // Optimistic UI
    this.followingMap[targetUserId] = !wasFollowing;

    try {
      const res = await this.api.put(`/users/${targetUserId}/follow`);

      const updatedMe = res.data?.data?.currentUser || res.data?.currentUser;
      if (updatedMe) {
        this.auth.updateUser(updatedMe);
      } else {
        const currentFollowing = Array.isArray(this.auth.user?.following) ? this.auth.user.following : [];
        if (wasFollowing) {
          this.auth.updateUser({
            following: currentFollowing.filter((f: any) => (typeof f === 'object' ? f._id : f) !== targetUserId)
          });
        } else {
          this.auth.updateUser({ following: [...currentFollowing, targetUserId] });
        }
      }

      this.users = this.users.map(u => {
        if (u._id !== targetUserId) return u;
        const delta = wasFollowing ? -1 : 1;
        return {
          ...u,
          followersCount: Math.max(0, (u.followersCount ?? u.followers?.length ?? 0) + delta)
        };
      });

    } catch (err) {
      this.followingMap[targetUserId] = wasFollowing;
      console.error('Follow/unfollow failed', err);
    }
  }

  get filteredUsers() {
    if (!this.searchQuery) return this.users;
    const lower = this.searchQuery.toLowerCase();
    return this.users.filter(u =>
      u.name?.toLowerCase().includes(lower) ||
      u.username?.toLowerCase().includes(lower)
    );
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  dummyArray = [1, 2, 3];

  viewMore() {
    this.router.navigate(['/suggested-friends']);
  }
}
