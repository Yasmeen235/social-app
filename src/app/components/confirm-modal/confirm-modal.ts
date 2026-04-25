import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.html',
  styleUrls: ['./confirm-modal.css'],
  standalone: false
})
export class ConfirmModal {
  @Input() title = 'Are you sure?';
  @Input() message = 'Are you sure you want to proceed?';
  @Input() isProcessing = false;

  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();

  onOverlayClick(e: Event) {
    if ((e.target as HTMLElement).classList.contains('modal-overlay')) {
      if (!this.isProcessing) this.cancel.emit();
    }
  }
}
