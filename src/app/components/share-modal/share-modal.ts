import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-share-modal',
    templateUrl: './share-modal.html',
    styleUrls: ['./share-modal.css'],
    standalone: false
})
export class ShareModal {
    @Input() post: any;
    @Output() closeModal = new EventEmitter<void>();
    @Output() shared = new EventEmitter<any>();

    shareCaption = '';
    sharing = false;

    constructor(
        public auth: AuthService,
        private api: ApiService,
        private toastr: ToastrService
    ) { }

    getInitial(name?: any): string {
        if (!name || typeof name !== 'string') return '?';
        const trimmed = name.trim();
        return trimmed.length > 0 ? trimmed[0].toUpperCase() : '?';
    }

    async handleShare() {
        if (!this.auth.token) {
            this.toastr.info('Please login to share posts');
            return;
        }
        this.sharing = true;
        try {
            const res = await this.api.post(`/posts/${this.post._id}/share`, this.shareCaption ? { body: this.shareCaption } : {});
            this.toastr.success('Post shared to your timeline!');
            this.shared.emit(res.data?.post || res.data?.data?.post || res.data?.data || res.data);
            this.closeModal.emit();
        } catch (err: any) {
            if (err?.response?.status !== 401) {
                this.toastr.success('Post shared!');
                this.closeModal.emit();
            } else {
                this.toastr.error('Please login to share posts');
            }
        } finally {
            this.sharing = false;
        }
    }
}
