import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-all-suggested-friends',
  templateUrl: './all-suggested-friends.html',
  styleUrls: ['./all-suggested-friends.css'],
  standalone: false
})
export class AllSuggestedFriends implements OnInit {
  users: any[] = [];
  loading = true;
  followingMap: { [key: string]: boolean } = {};
  searchQuery = '';
  total = 0;
  page = 1;
  hasMore = true;
  loadingMore = false;
  readonly LIMIT = 20;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private router: Router
  ) { }

  ngOnInit() {
    this.fetchSuggestedUsers(1, false);
  }

  toIdSet(followingList: any[]) {
    if (!Array.isArray(followingList)) return new Set();
    return new Set(followingList.map(f => typeof f === 'object' ? f._id : f));
  }

  async fetchSuggestedUsers(pageNum = 1, append = false) {
    if (typeof window === 'undefined' || !this.auth.token) {
      this.loading = false;
      return;
    }
    if (pageNum === 1) this.loading = true;
    else this.loadingMore = true;

    try {
      const res = await this.api.get(`/users/suggestions?limit=${this.LIMIT}&page=${pageNum}`);
      const data = res.data;
      let fetched = data?.data?.suggestions || data?.suggestions || data?.data?.users || data?.users || (Array.isArray(data?.data) ? data.data : null) || (Array.isArray(data) ? data : []);
      if (!Array.isArray(fetched)) fetched = [];

      const count = data?.data?.total || data?.total || data?.data?.count || data?.count || fetched.length;

      fetched = fetched.filter((u: any) => u._id !== this.auth.user?._id);

      if (append) {
        this.users = [...this.users, ...fetched];
      } else {
        this.users = fetched;
        this.total = count;
      }

      this.hasMore = fetched.length >= this.LIMIT;

      const followingIds = this.toIdSet(this.auth.user?.following || []);
      const map: any = {};
      fetched.forEach((u: any) => { map[u._id] = followingIds.has(u._id); });
      this.followingMap = { ...this.followingMap, ...map };

    } catch (err) {
      console.error('Failed to fetch users', err);
    } finally {
      this.loading = false;
      this.loadingMore = false;
    }
  }

  async handleFollow(targetUserId: string) {
    const wasFollowing = this.followingMap[targetUserId];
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

      this.users = this.users.map((u: any) => {
        if (u._id !== targetUserId) return u;
        const delta = wasFollowing ? -1 : 1;
        const currentCount = u.followersCount ?? u.followers?.length ?? 0;
        return { ...u, followersCount: Math.max(0, currentCount + delta) };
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

  loadMore() {
    this.page++;
    this.fetchSuggestedUsers(this.page, true);
  }

  goBack() {
    this.router.navigate(['/']);
  }

  dummyArray = [1, 2, 3, 4, 5, 6];
}
