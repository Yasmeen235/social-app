import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-edit-post-modal',
  templateUrl: './edit-post-modal.html',
  styleUrls: ['./edit-post-modal.css'],
  standalone: false
})
export class EditPostModal implements OnInit {
  @Input() post: any;
  @Output() closeModal = new EventEmitter<void>();
  @Output() postUpdated = new EventEmitter<any>();

  editForm!: FormGroup;
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private api: ApiService,
    private toastr: ToastrService
  ) { }

  ngOnInit() {
    this.editForm = this.fb.group({
      body: [this.post?.body || '', Validators.required]
    });
  }

  onOverlayClick(e: Event) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
      this.closeModal.emit();
    }
  }

  async onSubmit() {
    if (this.editForm.invalid) return;
    this.isSubmitting = true;
    try {
      const res = await this.api.put(`/posts/${this.post._id}`, { body: this.editForm.value.body });
      this.toastr.success('Post updated');
      const updated = res.data?.post || res.data?.data?.post || res.data?.data || res.data;
      this.postUpdated.emit(updated);
    } catch (err: any) {
      this.toastr.error(err?.response?.data?.message || 'Failed to update post');
    } finally {
      this.isSubmitting = false;
    }
  }
}
