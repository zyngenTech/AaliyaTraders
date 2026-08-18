import { Component, inject } from '@angular/core';
import { NotificationService, Toast } from '../core/services/notification.service';

@Component({
  selector: 'app-toast',
  template: `
    @if (note.toast; as t) {
      <div class="toast-box toast-{{ t.kind }}" role="status" aria-live="polite">
        <i class="bi {{ icon(t.kind) }}"></i>
        <span>{{ t.text }}</span>
      </div>
    }
  `,
})
export class ToastComponent {
  note = inject(NotificationService);

  icon(kind: Toast['kind']): string {
    switch (kind) {
      case 'success':
        return 'bi-check-circle-fill';
      case 'danger':
        return 'bi-x-circle-fill';
      case 'warning':
        return 'bi-exclamation-triangle-fill';
      default:
        return 'bi-info-circle-fill';
    }
  }
}
