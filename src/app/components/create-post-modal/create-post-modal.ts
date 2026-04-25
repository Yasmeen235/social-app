import { Component, EventEmitter, Output, ViewChild, ElementRef, OnInit, Input } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

interface PrivacyOption {
  value: string;
  iconSrc: string;
  label: string;
  sub: string;
}

const PRIVACY_OPTIONS: PrivacyOption[] = [
  { value: 'public', iconSrc: 'globe', label: 'Public', sub: 'Anyone can see this post' },
  { value: 'followers', iconSrc: 'users', label: 'Followers', sub: 'Only your followers can see this' },
  { value: 'private', iconSrc: 'lock', label: 'Only me', sub: 'Only you can see this post' },
];

@Component({
  selector: 'app-create-post-modal',
  templateUrl: './create-post-modal.html',
  styleUrls: ['./create-post-modal.css'],
  standalone: false
})
export class CreatePostModal implements OnInit {
  @Input() startWithMode: 'photo' | 'feeling' | null = null;
  @Output() closeModal = new EventEmitter<void>();
  @Output() postCreated = new EventEmitter<any>();
  @ViewChild('fileInput') fileInput!: ElementRef;

  postForm!: FormGroup;
  imagePreview: string | null = null;
  selectedFile: File | null = null;

  showPrivacyMenu = false;
  privacy = 'public';
  privacyOptions = PRIVACY_OPTIONS;
  isSubmitting = false;

  showEmojiPicker = false;
  commonEmojis = ['😀', '😂', '😍', '😊', '🥰', '😎', '😢', '🔥', '👍', '❤️', '🥳', '🙌'];

  constructor(
    public auth: AuthService,
    private fb: FormBuilder,
    private api: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.postForm = this.fb.group({
      body: ['', Validators.required]
    });

    if (this.startWithMode === 'photo') {
      setTimeout(() => this.fileInput.nativeElement.click(), 100);
    } else if (this.startWithMode === 'feeling') {
      this.showEmojiPicker = true;
    }
  }

  addEmoji(emoji: string) {
    const cur = this.postForm.get('body')?.value || '';
    this.postForm.patchValue({ body: cur + emoji });
  }

  get selectedPrivacy() {
    return this.privacyOptions.find(p => p.value === this.privacy) || this.privacyOptions[0];
  }

  get firstName() {
    return this.auth.user?.name?.split(' ')[0] || 'there';
  }

  getInitial(n?: string) {
    return n ? n.trim()[0].toUpperCase() : '?';
  }

  selectPrivacy(val: string) {
    this.privacy = val;
    this.showPrivacyMenu = false;
  }

  handleImageChange(e: any) {
    const file = e.target.files[0];
    if (file) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = () => this.imagePreview = reader.result as string;
      reader.readAsDataURL(file);
    }
  }

  removeImage() {
    this.imagePreview = null;
    this.selectedFile = null;
    if (this.fileInput?.nativeElement) {
      this.fileInput.nativeElement.value = '';
    }
  }

  onOverlayClick(e: Event) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
      this.closeModal.emit();
    }
  }

  async onSubmit() {
    if (this.postForm.invalid) return;

    this.isSubmitting = true;
    try {
      const formData = new FormData();
      formData.append('body', this.postForm.value.body);
      formData.append('privacy', this.privacy);
      if (this.selectedFile) {
        formData.append('image', this.selectedFile);
      }

      const res = await this.api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      this.toastr.success('Post created successfully!');
      const newPost = res.data?.post || res.data?.data?.post || res.data?.data || res.data;

      this.postCreated.emit(newPost);
      this.closeModal.emit();
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to create post');
    } finally {
      this.isSubmitting = false;
    }
  }
}
