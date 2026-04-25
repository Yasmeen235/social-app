import { Component, OnInit, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.html',
  styleUrls: ['./profile.css'],
  standalone: false
})
export class Profile implements OnInit, AfterViewInit {
  myPosts: any[] = [];
  savedPosts: any[] = [];
  loadingPosts = true;
  loadingSaved = false;
  uploadingPhoto = false;
  uploadingCover = false;

  activeTab = 'posts';
  coverImage: string | null = null;
  profileStats: any = null;

  @ViewChild('photoRef') photoRef!: ElementRef;
  @ViewChild('coverRef') coverRef!: ElementRef;
  @ViewChild('tabsRef') tabsRef!: ElementRef;

  securityForm!: FormGroup;

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private toastr: ToastrService
  ) {
    this.coverImage = this.auth.user?.coverPhoto || null;
  }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.activeTab = params['tab'];
      }
      this.handleScroll(params['sidebar']);
      this.loadSavedIfActive();
    });

    this.securityForm = this.fb.group({
      currentPassword: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      rePassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });

    this.fetchFreshData();
    this.fetchMyPosts();
  }

  ngAfterViewInit() {
    this.handleScroll(this.route.snapshot.queryParams['sidebar']);
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('rePassword')?.value ? null : { mismatch: true };
  }

  handleScroll(sidebarParam: string) {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      if (sidebarParam === 'myposts' || sidebarParam === 'saved') {
        if (this.tabsRef?.nativeElement && typeof this.tabsRef.nativeElement.getBoundingClientRect === 'function') {
          const topOffset = this.tabsRef.nativeElement.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: topOffset, behavior: 'smooth' });
        }
      } else if (!sidebarParam) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 150);
  }

  fetchFreshData() {
    if (typeof window === 'undefined' || !this.auth.user?._id || !this.auth.token) return;
    this.api.get('/users/profile-data')
      .then(res => {
        const fresh = res.data?.user || res.data?.data?.user || res.data?.data || res.data;
        if (fresh && fresh._id) {
          this.auth.updateUser(fresh);
          this.profileStats = fresh;
          if (fresh.coverPhoto) this.coverImage = fresh.coverPhoto;
        }
      }).catch(() => { });
  }

  fetchMyPosts() {
    if (typeof window === 'undefined' || !this.auth.user?._id || !this.auth.token) return;
    this.loadingPosts = true;
    this.api.get(`/users/${this.auth.user._id}/posts?limit=50`)
      .then(res => {
        this.myPosts = res.data?.posts || res.data?.data?.posts || res.data?.data || [];
      })
      .catch(() => this.toastr.error('Failed to load your posts'))
      .finally(() => this.loadingPosts = false);
  }

  switchTab(tab: string) {
    this.activeTab = tab;
    this.loadSavedIfActive();
  }

  async loadSavedIfActive() {
    if (typeof window === 'undefined' || !this.auth.token || this.activeTab !== 'saved' || this.savedPosts.length > 0) return;
    this.loadingSaved = true;

    try {
      const res = await this.api.get('/posts/saved');
      this.savedPosts = res.data?.posts || res.data?.data?.posts || res.data?.savedPosts || res.data?.data || [];
    } catch {
      try {
        const savedIds = JSON.parse(localStorage.getItem('savedPosts') || '[]');
        if (savedIds.length === 0) { this.savedPosts = []; return; }

        const results = await Promise.allSettled(
          savedIds.map((id: string) => this.api.get(`/posts/${id}`))
        );
        this.savedPosts = results
          .filter(r => r.status === 'fulfilled')
          .map((r: any) => r.value.data?.post || r.value.data?.data?.post || r.value.data?.data || r.value.data)
          .filter(Boolean);
      } catch {
        this.savedPosts = [];
      }
    } finally {
      this.loadingSaved = false;
    }
  }

  async handlePhotoChange(e: any) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) { this.toastr.error('Max 4MB'); return; }

    this.uploadingPhoto = true;
    try {
      const formData = new FormData();
      formData.append('photo', file);
      await this.api.put('/users/upload-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      this.toastr.success('Profile photo updated!');
      const me = await this.api.get('/users/profile-data');
      this.auth.updateUser(me.data?.user || me.data?.data?.user || me.data?.data || me.data);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Upload failed');
    } finally {
      this.uploadingPhoto = false;
      if (this.photoRef?.nativeElement) this.photoRef.nativeElement.value = '';
    }
  }

  async handleCoverChange(e: any) {
    const file = e.target.files[0];
    if (!file) return;

    this.uploadingCover = true;
    const reader = new FileReader();
    reader.onload = () => this.coverImage = reader.result as string;
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append('coverPhoto', file);
      await this.api.put('/users/upload-cover', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      this.toastr.success('Cover photo updated!');
    } catch {
      // ignore
    } finally {
      this.uploadingCover = false;
      if (this.coverRef?.nativeElement) this.coverRef.nativeElement.value = '';
    }
  }

  handleLogout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  getInitial(name?: any): string {
    if (!name || typeof name !== 'string') return '?';
    const trimmed = name.trim();
    return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
  }

  get username() {
    return this.auth.user?.username || this.auth.user?.name?.split(' ').join('').toLowerCase();
  }

  get statsUser() {
    return this.profileStats || this.auth.user;
  }

  get followersCount() {
    return this.statsUser?.followersCount ?? (Array.isArray(this.statsUser?.followers) ? this.statsUser.followers.length : 0);
  }

  get followingCount() {
    return this.statsUser?.followingCount ?? (Array.isArray(this.statsUser?.following) ? this.statsUser.following.length : 0);
  }

  get bookmarksCount() {
    return this.auth.user?.savedPosts?.length ?? this.savedPosts.length;
  }

  get displayedPosts() {
    return this.activeTab === 'posts' ? this.myPosts : this.savedPosts;
  }

  get isLoading() {
    return this.activeTab === 'posts' ? this.loadingPosts : this.loadingSaved;
  }

  async updatePassword() {
    if (this.securityForm.invalid) {
      this.securityForm.markAllAsTouched();
      return;
    }

    try {
      const vals = this.securityForm.value;
      await this.api.patch('/users/change-password', {
        password: vals.currentPassword,
        newPassword: vals.password
      });
      this.toastr.success('Password updated!');
      this.securityForm.reset();
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed');
    }
  }

  handlePostDeleted(id: string) {
    this.myPosts = this.myPosts.filter(p => p._id !== id);
    this.savedPosts = this.savedPosts.filter(p => p._id !== id);
  }

  handlePostUpdated(updated: any) {
    this.myPosts = this.myPosts.map(p => p._id === updated._id ? updated : p);
    this.savedPosts = this.savedPosts.map(p => p._id === updated._id ? updated : p);
  }
}
